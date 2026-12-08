import { Inject, Injectable } from '@nestjs/common';
import Redis from 'ioredis';
import { PrismaService } from '@app/database';
import { REDIS_CLIENT } from '@app/redis';
import { StructuredLogger } from '@app/common';

export interface CachedProjectVotes {
  realUpvotes: number;
  realDownvotes: number;
}

export interface ProcessVoteResult {
  status: 'UPVOTED' | 'DOWNVOTED' | 'SWITCHED' | 'CANCELLED';
  userVote: 'UP' | 'DOWN' | null;
}

@Injectable()
export class AuditVoteCacheService {
  private readonly logger = new StructuredLogger(AuditVoteCacheService.name);
  private readonly ttlSeconds = 86400;

  constructor(
    @Inject(REDIS_CLIENT) private readonly redisClient: Redis | null,
    private readonly prisma: PrismaService,
  ) {}

  private countsKey(projectId: string): string {
    return `audit:votes:counts:${projectId}`;
  }

  private usersKey(projectId: string): string {
    return `audit:votes:users:${projectId}`;
  }

  private isRedisReady(): boolean {
    return Boolean(this.redisClient && this.redisClient.status === 'ready');
  }

  async getCachedProjectVotes(projectId: string): Promise<CachedProjectVotes | null> {
    if (this.isRedisReady()) {
      try {
        const data = await this.redisClient!.hgetall(this.countsKey(projectId));
        if (data && data.upvotes !== undefined && data.downvotes !== undefined) {
          return {
            realUpvotes: Math.max(0, Number(data.upvotes) || 0),
            realDownvotes: Math.max(0, Number(data.downvotes) || 0),
          };
        }
        return null;
      } catch (error) {
        this.logger.warn('redis_vote_cache_read_failed', {
          projectId,
          error: (error as Error).message,
        });
      }
    }

    const project = await this.prisma.auditProject.findUnique({
      where: { id: projectId },
      select: { realUpvotes: true, realDownvotes: true },
    });
    return project
      ? { realUpvotes: project.realUpvotes, realDownvotes: project.realDownvotes }
      : null;
  }

  async setCachedProjectVotes(
    projectId: string,
    realUpvotes: number,
    realDownvotes: number,
  ): Promise<void> {
    if (!this.isRedisReady()) return;

    try {
      const key = this.countsKey(projectId);
      const pipeline = this.redisClient!.pipeline();
      pipeline.hset(key, {
        upvotes: String(Math.max(0, realUpvotes)),
        downvotes: String(Math.max(0, realDownvotes)),
      });
      pipeline.expire(key, this.ttlSeconds);
      await pipeline.exec();
    } catch (error) {
      this.logger.warn('redis_vote_cache_write_failed', {
        projectId,
        error: (error as Error).message,
      });
    }
  }

  async processVote(
    projectId: string,
    userId: string,
    isUpvote: boolean,
  ): Promise<ProcessVoteResult> {
    let previousVote: 'UP' | 'DOWN' | null = null;

    if (this.isRedisReady()) {
      try {
        const cachedUserVote = await this.redisClient!.hget(this.usersKey(projectId), userId);
        if (cachedUserVote === 'UP' || cachedUserVote === 'DOWN') {
          previousVote = cachedUserVote;
        }
      } catch (error) {
        this.logger.warn('redis_user_vote_read_failed', {
          projectId,
          userId,
          error: (error as Error).message,
        });
      }
    }

    if (!previousVote) {
      const existing = await this.prisma.auditVote.findUnique({
        where: { projectId_userId: { projectId, userId } },
        select: { isUpvote: true },
      });
      if (existing) {
        previousVote = existing.isUpvote ? 'UP' : 'DOWN';
      }
    }

    const targetVote: 'UP' | 'DOWN' = isUpvote ? 'UP' : 'DOWN';
    let upDelta = 0;
    let downDelta = 0;
    let result: ProcessVoteResult;

    if (!previousVote) {
      if (isUpvote) {
        upDelta = 1;
        result = { status: 'UPVOTED', userVote: 'UP' };
      } else {
        downDelta = 1;
        result = { status: 'DOWNVOTED', userVote: 'DOWN' };
      }
    } else if (previousVote === targetVote) {
      if (isUpvote) upDelta = -1;
      else downDelta = -1;
      result = { status: 'CANCELLED', userVote: null };
    } else {
      if (isUpvote) {
        upDelta = 1;
        downDelta = -1;
      } else {
        upDelta = -1;
        downDelta = 1;
      }
      result = { status: 'SWITCHED', userVote: targetVote };
    }

    if (this.isRedisReady()) {
      try {
        const countsKey = this.countsKey(projectId);
        const usersKey = this.usersKey(projectId);
        const pipeline = this.redisClient!.pipeline();
        if (upDelta !== 0) pipeline.hincrby(countsKey, 'upvotes', upDelta);
        if (downDelta !== 0) pipeline.hincrby(countsKey, 'downvotes', downDelta);
        pipeline.expire(countsKey, this.ttlSeconds);
        if (result.userVote) {
          pipeline.hset(usersKey, userId, result.userVote);
        } else {
          pipeline.hdel(usersKey, userId);
        }
        pipeline.expire(usersKey, this.ttlSeconds);
        await pipeline.exec();
      } catch (error) {
        this.logger.warn('redis_vote_pipeline_failed', {
          projectId,
          userId,
          error: (error as Error).message,
        });
      }
    }

    const currentProject = await this.prisma.auditProject.findUnique({
      where: { id: projectId },
      select: { realUpvotes: true, realDownvotes: true },
    });
    if (currentProject) {
      await this.prisma.auditProject.update({
        where: { id: projectId },
        data: {
          realUpvotes: Math.max(0, currentProject.realUpvotes + upDelta),
          realDownvotes: Math.max(0, currentProject.realDownvotes + downDelta),
        },
      });
    }

    return result;
  }
}


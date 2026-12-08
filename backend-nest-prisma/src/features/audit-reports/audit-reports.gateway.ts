import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { StructuredLogger } from '@app/common';

@WebSocketGateway({
  cors: { origin: '*' },
  namespace: '/audit-live',
})
export class AuditReportsGateway {
  private readonly logger = new StructuredLogger(AuditReportsGateway.name);

  @WebSocketServer()
  server: Server;

  @SubscribeMessage('join_project_room')
  handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { projectId: string },
  ) {
    client.join(`project:${data.projectId}`);
    this.logger.log('client_joined_audit_room', {
      clientId: client.id,
      projectId: data.projectId,
    });
  }

  @SubscribeMessage('leave_project_room')
  handleLeaveRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { projectId: string },
  ) {
    client.leave(`project:${data.projectId}`);
  }

  broadcastViewUpdate(
    projectId: string,
    payload: { viewCount: number },
  ) {
    this.server.to(`project:${projectId}`).emit('dossier_views_updated', payload);
  }

  broadcastNewComment(projectId: string, comment: any) {
    this.server.to(`project:${projectId}`).emit('new_categorized_comment', comment);
  }

  broadcastYoutubeVideoApproved(projectId: string, video: any) {
    this.server.to(`project:${projectId}`).emit('youtube_video_approved', video);
  }
}

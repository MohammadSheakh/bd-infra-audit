"use client";

import * as React from "react";
import { io, type Socket } from "socket.io-client";

const WS_BASE =
  process.env.NEXT_PUBLIC_WS_URL || "http://localhost:6733";

export function useSocket(namespace = "/audit-live"): Socket | null {
  const [socket, setSocket] = React.useState<Socket | null>(null);

  React.useEffect(() => {
    const ns = namespace.startsWith("/") ? namespace : `/${namespace}`;
    const instance = io(`${WS_BASE.replace(/\/$/, "")}${ns}`, {
      transports: ["websocket", "polling"],
      autoConnect: true,
    });

    setSocket(instance);

    return () => {
      instance.disconnect();
      setSocket(null);
    };
  }, [namespace]);

  return socket;
}


import type {
  CarCustomization,
  MultiplayerRoomState,
  RemoteRacerState,
  TrackId,
} from './types';

export interface MultiplayerCallbacks {
  onSessionInit?: (playerId: string) => void;
  onConnectionChange?: (connected: boolean) => void;
  onRoomState?: (room: MultiplayerRoomState | null) => void;
  onError?: (message: string) => void;
  onRaceStart?: (payload: {
    room: MultiplayerRoomState;
    racers: RemoteRacerState[];
    startTimestamp: number;
  }) => void;
  onRacerUpdate?: (racer: Partial<RemoteRacerState> & { id: string }) => void;
  onRacerLeft?: (playerId: string) => void;
}

const FALLBACK_REMOTE_WS_URL =
  'wss://ais-pre-lmkvova5kmgqth4uw4ykhe-627894897848.asia-northeast1.run.app/ws';

export function resolveMultiplayerWsUrl(): string {
  const envUrl = import.meta.env?.VITE_MULTIPLAYER_WS_URL;
  if (typeof envUrl === 'string' && envUrl.trim().length > 0) {
    return envUrl.trim();
  }

  if (typeof window === 'undefined') {
    return 'ws://localhost:3000/ws';
  }

  const { protocol, hostname, host } = window.location;
  const isExternalStaticHost =
    protocol === 'capacitor:' ||
    protocol === 'file:' ||
    hostname === 'appassets.androidplatform.net' ||
    hostname.endsWith('.github.io') ||
    (hostname === 'localhost' && window.location.port === '');

  if (isExternalStaticHost) {
    return FALLBACK_REMOTE_WS_URL;
  }

  const wsProtocol = protocol === 'https:' ? 'wss:' : 'ws:';
  return `${wsProtocol}//${host}/ws`;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private connectPromise: Promise<void> | null = null;
  private callbacks: MultiplayerCallbacks;
  public playerId: string | null = null;

  constructor(callbacks: MultiplayerCallbacks) {
    this.callbacks = callbacks;
  }

  public isConnected(): boolean {
    return this.ws !== null && this.ws.readyState === WebSocket.OPEN;
  }

  public connect(): Promise<void> {
    if (this.isConnected()) {
      return Promise.resolve();
    }
    if (this.connectPromise) {
      return this.connectPromise;
    }

    this.connectPromise = new Promise<void>((resolve, reject) => {
      let settled = false;
      const ws = new WebSocket(resolveMultiplayerWsUrl());
      this.ws = ws;

      const timeout = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          this.connectPromise = null;
          ws.close();
          reject(new Error('Koneksi ke server Mabar habis waktu. Pastikan server aktif dan coba lagi.'));
        }
      }, 15000);

      ws.onopen = () => {
        window.clearTimeout(timeout);
        this.callbacks.onConnectionChange?.(true);
        if (!settled) {
          settled = true;
          this.connectPromise = null;
          resolve();
        }
      };

      ws.onmessage = (event) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(event.data));
        } catch {
          return;
        }

        switch (msg.type) {
          case 'session:init':
            if (typeof msg.playerId === 'string') {
              this.playerId = msg.playerId;
              this.callbacks.onSessionInit?.(msg.playerId);
            }
            break;
          case 'room:state':
            this.callbacks.onRoomState?.(msg.room as MultiplayerRoomState);
            break;
          case 'room:left':
            this.callbacks.onRoomState?.(null);
            break;
          case 'room:error':
            if (typeof msg.message === 'string') {
              this.callbacks.onError?.(msg.message);
            }
            break;
          case 'race:start':
            this.callbacks.onRaceStart?.({
              room: msg.room as MultiplayerRoomState,
              racers: msg.racers as RemoteRacerState[],
              startTimestamp: Number(msg.startTimestamp || Date.now()),
            });
            break;
          case 'race:update':
            if (msg.racer && typeof msg.racer === 'object') {
              this.callbacks.onRacerUpdate?.(
                msg.racer as Partial<RemoteRacerState> & { id: string }
              );
            }
            break;
          case 'race:player_left':
            if (typeof msg.playerId === 'string') {
              this.callbacks.onRacerLeft?.(msg.playerId);
            }
            break;
        }
      };

      ws.onerror = () => {
        window.clearTimeout(timeout);
        if (!settled) {
          settled = true;
          this.connectPromise = null;
          reject(new Error('Gagal terhubung ke server Mabar.'));
        }
      };

      ws.onclose = () => {
        window.clearTimeout(timeout);
        if (this.ws === ws) {
          this.ws = null;
          this.connectPromise = null;
          this.callbacks.onConnectionChange?.(false);
        }
      };
    });

    return this.connectPromise;
  }

  private send(payload: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  public async createRoom(params: {
    playerName: string;
    carId: string;
    customization: CarCustomization;
    trackId: TrackId;
  }): Promise<void> {
    await this.connect();
    this.send({ type: 'room:create', ...params });
  }

  public async joinRoom(params: {
    code: string;
    playerName: string;
    carId: string;
    customization: CarCustomization;
  }): Promise<void> {
    await this.connect();
    this.send({ type: 'room:join', ...params });
  }

  public updateCar(carId: string, customization: CarCustomization): void {
    this.send({ type: 'room:update_car', carId, customization });
  }

  public updateTrack(trackId: TrackId): void {
    this.send({ type: 'room:update_track', trackId });
  }

  public toggleReady(ready: boolean): void {
    this.send({ type: 'room:toggle_ready', ready });
  }

  public startRace(): void {
    this.send({ type: 'room:start' });
  }

  public returnToLobby(): void {
    this.send({ type: 'room:return_lobby' });
  }

  public sendRaceState(state: {
    x: number;
    z: number;
    heading: number;
    speed: number;
    steerAngle: number;
    lap: number;
    progress: number;
    finished: boolean;
  }): void {
    this.send({ type: 'race:state', ...state });
  }

  public leaveRoom(): void {
    this.send({ type: 'room:leave' });
    this.callbacks.onRoomState?.(null);
  }

  public dispose(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.connectPromise = null;
  }
}

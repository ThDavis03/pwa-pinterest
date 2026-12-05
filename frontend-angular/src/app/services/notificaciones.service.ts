import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SwPush } from '@angular/service-worker';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';
import { Pin } from '../models/pin.model';

interface VapidPublicKeyResponse {
  publicKey: string;
}

export interface NotificacionPayload {
  title?: string;
  body?: string;
  url?: string;
}

interface NotifyResponse {
  ok: boolean;
  sent?: number;
  failed?: number;
  removed?: number;
  message?: string;
}

export type TipoMensajeNotificacion = 'info' | 'exito' | 'error';

@Injectable({
  providedIn: 'root',
})
export class NotificacionesService {
  private readonly http = inject(HttpClient);
  private readonly swPush = inject(SwPush);
  private readonly router = inject(Router);

  private readonly apiUrl = environment.pushServerUrl.replace(/\/+$/, '');
  private temporizadorMensaje: ReturnType<typeof setTimeout> | null = null;

  readonly suscrito = signal<boolean>(false);
  readonly cargando = signal<boolean>(false);
  readonly enviando = signal<boolean>(false);
  readonly mensaje = signal<string | null>(null);
  readonly tipoMensaje = signal<TipoMensajeNotificacion>('info');

  constructor() {
    if (this.swPush.isEnabled) {
      this.swPush.subscription.subscribe((sub) => {
        this.suscrito.set(Boolean(sub));
      });

      this.swPush.notificationClicks.subscribe(({ notification }) => {
        const data = notification.data as Record<string, unknown> | undefined;
        const url = typeof data?.['url'] === 'string' ? data['url'] : '/';
        void this.router.navigateByUrl(url);
      });
    }
  }

  soportaNotificaciones(): boolean {
    return (
      typeof window !== 'undefined' &&
      'Notification' in window &&
      'serviceWorker' in navigator &&
      'PushManager' in window
    );
  }

  async activarNotificaciones(): Promise<void> {
    if (this.cargando()) {
      return;
    }

    if (!this.soportaNotificaciones()) {
      this.mostrarMensaje('Tu navegador no soporta notificaciones push.', 'error');
      return;
    }

    if (!this.swPush.isEnabled) {
      this.mostrarMensaje(
        'El Service Worker está inactivo (por ejemplo en ng serve). Compila en producción (ng build) y sirve la app para activar notificaciones.',
        'info'
      );
      return;
    }

    if (this.obtenerPermisoNotificacion() === 'denied') {
      this.mostrarMensaje(
        'El permiso de notificaciones fue rechazado. Habilítalo desde la configuración del navegador.',
        'error'
      );
      return;
    }

    this.cargando.set(true);
    try {
      const { publicKey } = await firstValueFrom(
        this.http.get<VapidPublicKeyResponse>(`${this.apiUrl}/vapid-public-key`)
      );

      if (!publicKey) {
        this.mostrarMensaje(
          'El servidor push no devolvió una clave pública VAPID válida.',
          'error'
        );
        return;
      }

      const suscripcion = await this.swPush.requestSubscription({
        serverPublicKey: publicKey,
      });

      await firstValueFrom(
        this.http.post(`${this.apiUrl}/subscribe`, suscripcion.toJSON())
      );

      this.suscrito.set(true);
      this.mostrarMensaje('Notificaciones push activadas correctamente.', 'exito');
    } catch (error: unknown) {
      if (this.obtenerPermisoNotificacion() === 'denied') {
        this.mostrarMensaje(
          'Rechazaste el permiso de notificaciones. Puedes habilitarlo luego en la configuración del navegador.',
          'error'
        );
      } else if (error instanceof HttpErrorResponse) {
        this.mostrarMensaje(
          'No se pudo conectar con el servidor de notificaciones push. Verifica que esté activo.',
          'error'
        );
      } else {
        this.mostrarMensaje(
          'No fue posible activar las notificaciones push en este momento.',
          'error'
        );
      }
    } finally {
      this.cargando.set(false);
    }
  }

  async enviarNotificacion(payload?: NotificacionPayload): Promise<void> {
    if (this.enviando()) {
      return;
    }

    if (!this.soportaNotificaciones()) {
      this.mostrarMensaje('Tu navegador no soporta notificaciones push.', 'error');
      return;
    }

    if (!this.swPush.isEnabled) {
      this.mostrarMensaje(
        'El Service Worker está inactivo (por ejemplo en ng serve). Compila en producción (ng build) y sirve la app para probar avisos push.',
        'info'
      );
      return;
    }

    this.enviando.set(true);
    try {
      const res = await firstValueFrom(
        this.http.post<NotifyResponse>(`${this.apiUrl}/notify`, payload ?? {})
      );

      if (res.sent && res.sent > 0) {
        this.mostrarMensaje('Notificación enviada correctamente.', 'exito');
      } else {
        this.mostrarMensaje(
          'No hay dispositivos suscritos. Pulsa "Activar notificaciones" primero.',
          'info'
        );
      }
    } catch {
      this.mostrarMensaje(
        'No se pudo conectar con el servidor de notificaciones push.',
        'error'
      );
    } finally {
      this.enviando.set(false);
    }
  }

  enviarPinDelDia(): Promise<void> {
    return this.enviarNotificacion({
      title: 'Pin del día',
      body: 'Descubre un nuevo pin destacado en la galería.',
      url: '/',
    });
  }

  notificarPinGuardado(pin: Pin): void {
    if (!this.swPush.isEnabled || !this.suscrito()) {
      return;
    }

    const payload: NotificacionPayload = {
      title: 'Pin guardado en Mis pines',
      body: `Guardaste el pin de ${pin.author} en tus favoritos.`,
      url: `/pin/${pin.id}`,
    };

    void firstValueFrom(
      this.http.post<NotifyResponse>(`${this.apiUrl}/notify`, payload)
    ).catch(() => {
      // Silencioso para no interrumpir el guardado de favoritos si el servidor no responde
    });
  }

  limpiarMensaje(): void {
    if (this.temporizadorMensaje) {
      clearTimeout(this.temporizadorMensaje);
      this.temporizadorMensaje = null;
    }
    this.mensaje.set(null);
  }

  private obtenerPermisoNotificacion(): NotificationPermission | null {
    return typeof Notification !== 'undefined' ? Notification.permission : null;
  }

  private mostrarMensaje(texto: string, tipo: TipoMensajeNotificacion): void {
    this.limpiarMensaje();
    this.tipoMensaje.set(tipo);
    this.mensaje.set(texto);

    this.temporizadorMensaje = setTimeout(() => {
      this.mensaje.set(null);
      this.temporizadorMensaje = null;
    }, 6500);
  }
}

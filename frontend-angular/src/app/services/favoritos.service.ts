import { Injectable, inject, signal } from '@angular/core';
import { Pin } from '../models/pin.model';
import { NotificacionesService } from './notificaciones.service';

@Injectable({
  providedIn: 'root',
})
export class FavoritosService {
  private readonly notificacionesService = inject(NotificacionesService);
  private readonly STORAGE_KEY = 'pwa_pinterest_favoritos';
  private readonly favoritosSignal = signal<Pin[]>(this.cargarDesdeStorage());

  readonly favoritos = this.favoritosSignal.asReadonly();

  obtenerFavoritos(): Pin[] {
    return this.favoritosSignal();
  }

  esFavorito(id: string): boolean {
    return this.favoritosSignal().some((pin) => pin.id === id);
  }

  agregarFavorito(pin: Pin): void {
    if (this.esFavorito(pin.id)) {
      return;
    }
    const actualizados = [pin, ...this.favoritosSignal()];
    this.favoritosSignal.set(actualizados);
    this.guardarEnStorage(actualizados);
    this.notificacionesService.notificarPinGuardado(pin);
  }

  quitarFavorito(id: string): void {
    const actualizados = this.favoritosSignal().filter((pin) => pin.id !== id);
    if (actualizados.length === this.favoritosSignal().length) {
      return;
    }
    this.favoritosSignal.set(actualizados);
    this.guardarEnStorage(actualizados);
  }

  alternarFavorito(pin: Pin): void {
    if (this.esFavorito(pin.id)) {
      this.quitarFavorito(pin.id);
    } else {
      this.agregarFavorito(pin);
    }
  }

  private cargarDesdeStorage(): Pin[] {
    if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
      return [];
    }

    try {
      const raw = window.localStorage.getItem(this.STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed.filter((item): item is Pin => this.esPinValido(item));
    } catch {
      return [];
    }
  }

  private guardarEnStorage(pines: Pin[]): void {
    if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') {
      return;
    }

    try {
      window.localStorage.setItem(this.STORAGE_KEY, JSON.stringify(pines));
    } catch {
      // Ignora errores de cuota o acceso restringido al almacenamiento
    }
  }

  private esPinValido(valor: unknown): valor is Pin {
    if (typeof valor !== 'object' || valor === null) {
      return false;
    }
    const item = valor as Record<string, unknown>;
    return (
      typeof item['id'] === 'string' &&
      typeof item['author'] === 'string' &&
      typeof item['width'] === 'number' &&
      Number.isFinite(item['width']) &&
      typeof item['height'] === 'number' &&
      Number.isFinite(item['height']) &&
      typeof item['url'] === 'string' &&
      typeof item['download_url'] === 'string'
    );
  }
}

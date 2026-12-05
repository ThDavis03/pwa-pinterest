import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Pin } from '../models/pin.model';

@Injectable({
  providedIn: 'root',
})
export class PicsumService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = 'https://picsum.photos';

  obtenerPines(page = 1, limit = 30): Observable<Pin[]> {
    const params = new HttpParams()
      .set('page', page.toString())
      .set('limit', limit.toString());

    return this.http.get<Pin[]>(`${this.baseUrl}/v2/list`, { params });
  }

  obtenerAltoProporcional(pin: Pick<Pin, 'width' | 'height'>, ancho = 400): number {
    const anchoSeguro = Math.max(1, Math.round(ancho));
    const proporcion = pin.width > 0 && pin.height > 0 ? pin.height / pin.width : 1;
    return Math.max(1, Math.round(anchoSeguro * proporcion));
  }

  obtenerUrlImagen(pin: Pick<Pin, 'id' | 'width' | 'height'>, ancho = 400): string {
    const anchoSeguro = Math.max(1, Math.round(ancho));
    const alto = this.obtenerAltoProporcional(pin, anchoSeguro);
    return `${this.baseUrl}/id/${encodeURIComponent(pin.id)}/${anchoSeguro}/${alto}`;
  }

  obtenerDetallePin(id: string): Observable<Pin> {
    return this.http.get<Pin>(`${this.baseUrl}/id/${encodeURIComponent(id)}/info`);
  }
}

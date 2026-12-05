import { Routes } from '@angular/router';
import { ExplorarComponent } from './pages/explorar/explorar.component';
import { MisPinesComponent } from './pages/mis-pines/mis-pines.component';
import { PinDetalleComponent } from './pages/pin-detalle/pin-detalle.component';

export const routes: Routes = [
  { path: '', component: ExplorarComponent },
  { path: 'pin/:id', component: PinDetalleComponent },
  { path: 'mis-pines', component: MisPinesComponent },
  { path: '**', redirectTo: '' },
];

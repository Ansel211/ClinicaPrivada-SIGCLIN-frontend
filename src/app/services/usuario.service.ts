import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';
import { Rol } from '../model/rol';

export interface Persona {
  id?: number;
  nombre: string;
  apellido: string;
  numeroDocumento: string;
  correo: string;
}

export interface Usuario {
  id?: number;
  email: string;
  username: string;
  estado: boolean;
  persona?: Persona;
  rol?: Rol;
}

export interface UsuarioPayload {
  nombre: string;
  apellido: string;
  numeroDocumento: string;
  correo: string;
  email: string;
  username: string;
  password?: string;
  estado: boolean;
  rolId: number;
}

@Injectable({
  providedIn: 'root'
})
export class UsuarioService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.url}/auth/usuarios`;

  getUsuarios(): Observable<Usuario[]> {
    return this.http.get<Usuario[]>(this.apiUrl);
  }

  crearUsuario(payload: UsuarioPayload): Observable<Usuario> {
    return this.http.post<Usuario>(this.apiUrl, payload);
  }

  actualizarUsuario(id: number, payload: UsuarioPayload): Observable<Usuario> {
    return this.http.put<Usuario>(`${this.apiUrl}/${id}`, payload);
  }

  eliminarUsuario(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }
}
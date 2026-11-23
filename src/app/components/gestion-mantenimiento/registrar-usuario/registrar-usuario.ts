import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Usuario, UsuarioPayload, UsuarioService } from '../../../services/usuario.service';
import { RolService } from '../../../services/rol.service';
import { ToastService } from '../../../services/toast.service';
import { Rol } from '../../../model/rol';
import { RegexConstants } from '../../../util/constant';

@Component({
  selector: 'app-registrar-usuario',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './registrar-usuario.html',
  styleUrl: './registrar-usuario.css'
})
export class RegistrarUsuarioComponent implements OnInit {
  private fb = inject(FormBuilder);
  private usuarioService = inject(UsuarioService);
  private rolService = inject(RolService);
  private toastService = inject(ToastService);
  public RC = RegexConstants;

  usuarios = signal<Usuario[]>([]);
  rolesDisponibles = signal<Rol[]>([]);

  modoEdicion = false;
  idUsuarioEnEdicion: number | null = null;

  usuarioForm: FormGroup = this.fb.group({
    nombre: ['', [Validators.required]],
    apellido: ['', [Validators.required]],
    numeroDocumento: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(20)]],
    email: ['', [Validators.required, Validators.email]],
    username: ['', [Validators.required]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    rolId: [null, [Validators.required]],
    estado: [true]
  });

  ngOnInit(): void {
    this.cargarRoles();
    this.cargarUsuarios();
  }

  cargarRoles(): void {
    this.rolService.getRoles().subscribe({
      next: (data) => this.rolesDisponibles.set(data.filter(r => r.activo)),
      error: (err) => console.error('Error al cargar roles:', err)
    });
  }

  cargarUsuarios(): void {
    this.usuarioService.getUsuarios().subscribe({
      next: (data) => this.usuarios.set(data),
      error: (err) => {
        this.toastService.showError('Error al cargar usuarios.');
        console.error('Error al cargar usuarios:', err);
      }
    });
  }

  seleccionarParaEditar(usuario: Usuario): void {
    this.modoEdicion = true;
    this.idUsuarioEnEdicion = usuario.id ?? null;

    // Al editar, la contraseña pasa a ser opcional
    this.usuarioForm.get('password')?.clearValidators();
    this.usuarioForm.get('password')?.updateValueAndValidity();

    this.usuarioForm.patchValue({
      nombre: usuario.persona?.nombre ?? '',
      apellido: usuario.persona?.apellido ?? '',
      numeroDocumento: usuario.persona?.numeroDocumento ?? '',
      email: usuario.email,
      username: usuario.username,
      password: '',
      rolId: usuario.rol?.idRol ?? null,
      estado: usuario.estado
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelarEdicion(): void {
    this.modoEdicion = false;
    this.idUsuarioEnEdicion = null;
    this.usuarioForm.reset({ estado: true });

    // Restaurar obligatoriedad de contraseña para nuevos registros
    this.usuarioForm.get('password')?.setValidators([Validators.required, Validators.minLength(6)]);
    this.usuarioForm.get('password')?.updateValueAndValidity();
  }

  guardarUsuario(): void {
    if (this.usuarioForm.invalid) {
      this.usuarioForm.markAllAsTouched();
      return;
    }

    const formVal = this.usuarioForm.value;
    const payload: UsuarioPayload = {
      nombre: formVal.nombre.trim(),
      apellido: formVal.apellido.trim(),
      numeroDocumento: formVal.numeroDocumento.trim(),
      correo: formVal.email.trim(),
      email: formVal.email.trim(),
      username: formVal.username.trim(),
      password: formVal.password ? formVal.password : undefined,
      estado: formVal.estado ?? true,
      rolId: Number(formVal.rolId)
    };

    if (this.modoEdicion && this.idUsuarioEnEdicion !== null) {
      this.usuarioService.actualizarUsuario(this.idUsuarioEnEdicion, payload).subscribe({
        next: () => {
          this.toastService.showSuccess('¡Usuario actualizado con éxito!');
          this.cancelarEdicion();
          this.cargarUsuarios();
        },
        error: (err) => {
          const msg = err?.error?.message || 'Error al actualizar el usuario.';
          this.toastService.showError(msg);
        }
      });
    } else {
      this.usuarioService.crearUsuario(payload).subscribe({
        next: () => {
          this.toastService.showSuccess('¡Usuario registrado con éxito!');
          this.cancelarEdicion();
          this.cargarUsuarios();
        },
        error: (err) => {
          const msg = err?.error?.message || 'Error al registrar el usuario.';
          this.toastService.showError(msg);
        }
      });
    }
  }

  eliminarUsuario(usuario: Usuario): void {
    if (!usuario.id) return;
    if (!confirm(`¿Está seguro de desactivar al usuario ${usuario.username}?`)) {
      return;
    }

    this.usuarioService.eliminarUsuario(usuario.id).subscribe({
      next: () => {
        this.toastService.showSuccess('Usuario desactivado correctamente.');
        if (this.idUsuarioEnEdicion === usuario.id) {
          this.cancelarEdicion();
        }
        this.cargarUsuarios();
      },
      error: () => this.toastService.showError('No se pudo desactivar el usuario.')
    });
  }
}
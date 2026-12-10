import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NgForm } from '@angular/forms';
import { PacienteService } from '../../../services/paciente.service';
import { ToastService } from '../../../services/toast.service';
import { RegexConstants, REGEX_PATTERNS } from '../../../util/constant';
import { mensajeDeError } from '../../../util/http-error';

@Component({
  selector: 'app-pacientes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './pacientes.html',
  styleUrl: './pacientes.css'
})
export class PacientesComponent implements OnInit {
  private pacienteService = inject(PacienteService);
  private toastService = inject(ToastService);
  public RC = RegexConstants;

  listaPacientes = signal<any[]>([]);

  // Filtros individuales por columna (estilo rúbrica de la profesora)
  filtro = signal({
    apellidoPaterno: '',
    apellidoMaterno: '',
    nombres: '',
    numDocumento: '',
    telefono: ''
  });

  // Lista filtrada reactivamente
  listaPacientesFiltrados = computed(() => {
    const f = this.filtro();
    return this.listaPacientes().filter(p =>
      (!f.apellidoPaterno || p.apellidoPaterno?.toLowerCase().includes(f.apellidoPaterno.toLowerCase().trim())) &&
      (!f.apellidoMaterno || p.apellidoMaterno?.toLowerCase().includes(f.apellidoMaterno.toLowerCase().trim())) &&
      (!f.nombres || p.nombres?.toLowerCase().includes(f.nombres.toLowerCase().trim())) &&
      (!f.numDocumento || p.numDocumento?.toLowerCase().includes(f.numDocumento.toLowerCase().trim())) &&
      (!f.telefono || p.telefono?.toLowerCase().includes(f.telefono.toLowerCase().trim()))
    );
  });

  fechaMaxima: string = new Date().toISOString().split('T')[0];

  modoEdicion = false;
  idPacienteEnEdicion: number | null = null;

  nuevoPaciente = {
    nombres: '',
    apellidoPaterno: '',
    apellidoMaterno: '',
    numDocumento: '',
    telefono: '',
    direccion: '',
    fechaNacimiento: ''
  };

  ngOnInit(): void {
    this.cargarPacientes();
  }

  cargarPacientes() {
    this.pacienteService.listarPacientes().subscribe({
      next: (data) => this.listaPacientes.set(data),
      error: (err: any) => console.error('Error al cargar pacientes', err)
    });
  }

  actualizarFiltro(campo: string, valor: string) {
    this.filtro.update(actual => ({ ...actual, [campo]: valor }));
  }

  limpiarFiltros() {
    this.filtro.set({
      apellidoPaterno: '',
      apellidoMaterno: '',
      nombres: '',
      numDocumento: '',
      telefono: ''
    });
  }

  seleccionarParaEditar(p: any) {
    this.modoEdicion = true;
    this.idPacienteEnEdicion = p.idPaciente;
    this.nuevoPaciente = {
      nombres: p.nombres,
      apellidoPaterno: p.apellidoPaterno,
      apellidoMaterno: p.apellidoMaterno,
      numDocumento: p.numDocumento,
      telefono: p.telefono || '',
      direccion: p.direccion || '',
      fechaNacimiento: p.fechaNacimiento || ''
    };
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelarEdicion(form?: NgForm) {
    this.modoEdicion = false;
    this.idPacienteEnEdicion = null;
    this.nuevoPaciente = {
      nombres: '',
      apellidoPaterno: '',
      apellidoMaterno: '',
      numDocumento: '',
      telefono: '',
      direccion: '',
      fechaNacimiento: ''
    };
    if (form) {
      form.resetForm();
    }
  }

  guardarPaciente(form: NgForm) {
    if (form.invalid) {
      this.toastService.show('Por favor corrija los campos marcados en rojo', 'warning');
      return;
    }

    if (this.nuevoPaciente.fechaNacimiento > this.fechaMaxima) {
      this.toastService.show('La fecha de nacimiento no puede ser mayor a la fecha actual', 'danger');
      return;
    }

    const nombres = this.nuevoPaciente.nombres.trim();
    const apPaterno = this.nuevoPaciente.apellidoPaterno.trim();
    const apMaterno = this.nuevoPaciente.apellidoMaterno.trim();
    const dni = this.nuevoPaciente.numDocumento.trim();
    const telefono = this.nuevoPaciente.telefono?.trim() || '';
    const direccion = this.nuevoPaciente.direccion?.trim() || '';

    if (
    !REGEX_PATTERNS.NOMBRE.test(nombres) ||
    !REGEX_PATTERNS.NOMBRE.test(apPaterno) ||
    !REGEX_PATTERNS.NOMBRE.test(apMaterno)
    ) {
      this.toastService.show('Nombres y apellidos deben tener entre 2 y 80 letras válidas.', 'warning');
      return;
    }

    if (!REGEX_PATTERNS.DNI_RUC.test(dni)) {
      this.toastService.show('El DNI debe tener 8 dígitos numéricos.', 'warning');
      return;
    }

    if (telefono && !REGEX_PATTERNS.TELEFONO.test(telefono)) {
      this.toastService.show('El teléfono debe ser un número válido (ej. 9 dígitos empezando con 9).', 'warning');
      return;
    }

    if (direccion && !REGEX_PATTERNS.TEXTO_GENERAL.test(direccion)) {
      this.toastService.show('La dirección contiene caracteres no permitidos.', 'warning');
      return;
    }

    this.nuevoPaciente = {
      ...this.nuevoPaciente,
      nombres,
      apellidoPaterno: apPaterno,
      apellidoMaterno: apMaterno,
      numDocumento: dni,
      telefono,
      direccion
    };

    if (this.modoEdicion && this.idPacienteEnEdicion) {
      this.pacienteService.actualizarPaciente(this.idPacienteEnEdicion, this.nuevoPaciente).subscribe({
        next: () => {
          this.toastService.show('¡Paciente actualizado con éxito!', 'success');
          this.cargarPacientes();
          this.cancelarEdicion(form);
        },
        error: (err: any) => {
          console.error('Error al actualizar paciente', err);
          this.toastService.show(mensajeDeError(err, 'Error al actualizar el paciente'), 'danger');
        }
      });
    } else {
      this.pacienteService.registrarPaciente(this.nuevoPaciente).subscribe({
        next: () => {
          this.toastService.show('¡Paciente registrado con éxito!', 'success');
          this.cargarPacientes();
          this.cancelarEdicion(form);
        },
        error: (err: any) => {
          console.error('Error al registrar paciente', err);
          this.toastService.show(mensajeDeError(err, 'Error al registrar el paciente'), 'danger');
        }
      });
    }
  }

  eliminarPaciente(p: any) {
    if (!confirm(`¿Está seguro de eliminar al paciente ${p.nombres} ${p.apellidoPaterno}?`)) {
      return;
    }

    this.pacienteService.eliminarPaciente(p.idPaciente).subscribe({
      next: () => {
        this.toastService.show('Paciente eliminado correctamente', 'success');
        if (this.idPacienteEnEdicion === p.idPaciente) {
          this.cancelarEdicion();
        }
        this.cargarPacientes();
      },
      error: (err: any) => {
        console.error('Error al eliminar paciente', err);
        this.toastService.show(mensajeDeError(err, 'No se pudo eliminar el paciente'), 'danger');
      }
    });
  }
}
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { NewUser } from '../models/new-user';
import { Observer } from 'rxjs';
import { AuthService } from '../service/auth.service';
import { CompetitionService } from '../service/competition.service';

@Component({
  selector: 'app-new-student',
  templateUrl: './new-student.component.html',
  styleUrls: ['./new-student.component.css']
})
export class NewStudentComponent {

  @Input() competitionId!: number;
  @Input() professorName!: string;
  @Input() competitionName!: string;
  @Output() close = new EventEmitter<string | void>();

  newUser!: NewUser;
  userName!: string;
  email!: string;
  password!: string;
  errMsj!: string;

  selectedFile: File | null = null;

  activeTab: string = 'single';
  fileError: string = '';

  constructor(private authService: AuthService, private competitionService: CompetitionService) { }

  onRegister(): void {
    const roles: string[] = ['student'];

    this.newUser = new NewUser(this.userName, this.email, this.password, roles);
    const observer: Observer<any> = {
      next: (userId) => {
        this.competitionService.createUser(this.competitionId, userId).subscribe({
          next: () => {
            console.log('Usuario vinculado a la competición exitosamente');
            this.close.emit('Usuario creado correctamente.');
          },
          error: (err) => console.error('Error al vincular al usuario:', err)
        });
      },
      error: (err) => {
        if (err.status === 409 && err.error) {
          const existingUserId = err.error;
          this.competitionService.createUser(this.competitionId, existingUserId).subscribe({
            next: () => {
              console.log('Usuario vinculado a la competición exitosamente');
              this.close.emit('Usuario creado correctamente.');
            },
            error: (err) => console.error('Error al vincular al usuario:', err)
          });
        } else {
          this.errMsj = err.error.mensaje;
          console.error('Error al crear la cuenta:', this.errMsj);
        }
      },
      complete: () => {
        this.close.emit();
      }
    };

    this.authService.new(this.newUser).subscribe(observer);
  }


  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    this.fileError = '';

    if (!file) {
      this.selectedFile = null;
      return;
    }

    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      this.selectedFile = null;
      event.target.value = '';
      this.close.emit('Error de formato: selecciona un archivo con extensión .xlsx.');
      return;
    }

    this.selectedFile = file;
  }


  addStudentExcel() {
    if (!this.selectedFile) return;

    this.fileError = '';
    const formData = new FormData();
    formData.append('file', this.selectedFile);

    this.competitionService.addByExcel(this.competitionId, formData).subscribe({
      next: (res) => {
        const msg = res?.message || 'Alumnos importados correctamente.';
        this.close.emit(msg);
      },
      error: (error) => {
        console.error('Error creando los alumnos', error);
        const msg =
          error?.error?.mensaje ||
          error?.error?.message ||
          'Error al importar el archivo. Revisa que tenga las columnas Nombre, Correo y Contraseña como texto.';
        this.close.emit(msg);
      }
    });
  }


}
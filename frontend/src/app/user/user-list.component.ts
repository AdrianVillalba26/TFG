import { Component, OnInit } from '@angular/core';
import { User } from '../models/user';
import { UserService } from '../service/user.service';
import { NavigationStart, Router } from '@angular/router';

@Component({
  selector: 'app-user-list',
  templateUrl: './user-list.component.html',
  styleUrls: ['./user-list.component.css']
})
export class UserListComponent implements OnInit {

  showBackButton: boolean = false;
  professorList: User[] = [];
  studentList: User[] = [];


  showAppModal: boolean = false;
  modalTitle: string = '';
  modalMessage: string = '';
  modalHeaderClass: string = 'modal-neutral-bg';
  isConfirmModal: boolean = false;
  confirmButtonText: string = 'Aceptar';
  confirmButtonClass: string = 'btn-primary';
  confirmModalCallback: (() => void) | null = null;
  closeModalCallback: (() => void) | null = null;


  constructor(private userService: UserService, private router: Router) {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        if (event.navigationTrigger == 'popstate') {
          this.router.navigate(['/usuarios']);
        }
      }
    });
  }

  ngOnInit(): void {
    this.userService.getAllProfessors().subscribe({
      next: (professors) => {
        this.professorList = professors;
      },
      error: (e) => {
        console.error('Error obteniendo los profesores', e)
      }
    });

    this.userService.getAllStudents().subscribe({
      next: (students) => {
        this.studentList = students;
      },
      error: (e) => {
        console.error('Error obteniendo los profesores', e)
      }
    });
  }

  addProfessor() {
    this.router.navigate(['/nuevoProfesor']);
  }

  deleteProfessor(professorName: string) {
    this.openConfirmModal(
      'Confirmar eliminación',
      '¿Está seguro de que desea eliminar este profesor?',
      'Eliminar',
      'btn-danger',
      () => {
        this.userService.deleteUser(professorName).subscribe({
          next: () => {
            this.professorList = this.professorList.filter(p => p.username !== professorName);
            this.openSuccessModal('Profesor eliminado correctamente.');
          },
          error: (e) => {
            console.log('Error eliminando al profesor', e);
            this.openErrorModal('Ha ocurrido un error al eliminar al profesor.');
          }
        });
      }
    );
  }

  deleteStudent(studentName: string) {
    this.openConfirmModal(
      'Confirmar eliminación',
      '¿Está seguro de que desea eliminar este alumno?',
      'Eliminar',
      'btn-danger',
      () => {
        this.userService.deleteUser(studentName).subscribe({
          next: () => {
            this.studentList = this.studentList.filter(s => s.username !== studentName);
            this.openSuccessModal('Alumno eliminado correctamente.');
          },
          error: (e) => {
            console.log('Error eliminando al alumno', e);
            this.openErrorModal('Ha ocurrido un error al eliminar al alumno.');
          }
        });
      }
    );
  }

  openConfirmModal(
    title: string,
    message: string,
    confirmText: string,
    confirmClass: string,
    onConfirm: () => void
  ) {
    this.modalTitle = title;
    this.modalMessage = message;
    this.modalHeaderClass = 'modal-neutral-bg';
    this.isConfirmModal = true;
    this.confirmButtonText = confirmText;
    this.confirmButtonClass = confirmClass;
    this.confirmModalCallback = onConfirm;
    this.closeModalCallback = null;
    this.showAppModal = true;
  }

  openSuccessModal(message: string, onClose?: () => void) {
    this.modalTitle = 'Operación Exitosa';
    this.modalMessage = message;
    this.modalHeaderClass = 'modal-success-bg';
    this.isConfirmModal = false;
    this.confirmModalCallback = null;
    this.closeModalCallback = onClose ?? null;
    this.showAppModal = true;
  }

  openErrorModal(message: string, onClose?: () => void) {
    this.modalTitle = 'Atención / Error';
    this.modalMessage = message;
    this.modalHeaderClass = 'modal-error-bg';
    this.isConfirmModal = false;
    this.confirmModalCallback = null;
    this.closeModalCallback = onClose ?? null;
    this.showAppModal = true;
  }

  confirmAppModal() {
    const cb = this.confirmModalCallback;
    this.showAppModal = false;
    this.isConfirmModal = false;
    this.confirmModalCallback = null;
    if (cb) {
      cb();
    }
  }

  closeAppModal() {
    this.showAppModal = false;
    this.isConfirmModal = false;
    this.confirmModalCallback = null;
    const cb = this.closeModalCallback;
    this.closeModalCallback = null;
    if (cb) {
      cb();
    }
  }

  navigateToWatchCompetitions(professorName: string) {
    this.router.navigate(['/competiciones'], { state: { professorName: professorName } });
  }

  navigateToEditUser(userName: string) {
    this.router.navigate([userName + '/editarUsuario']);
  }

  navigateToWordleList(professorName: string) {
    this.router.navigate(['/wordles', professorName], { state: { professorName: professorName } });
  }
}

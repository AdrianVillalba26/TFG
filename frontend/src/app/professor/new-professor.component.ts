import { Component } from '@angular/core';
import { NewUser } from '../models/new-user';
import { AuthService } from '../service/auth.service';
import { Observer } from 'rxjs';
import { NavigationStart, Router } from '@angular/router';

@Component({
  selector: 'app-new-professor',
  templateUrl: './new-professor.component.html',
  styleUrls: ['./new-professor.component.css']
})
export class NewProfessorComponent {

  newUser!: NewUser;
  userName!: string;
  email!: string;
  password!: string;
  isSubmitting = false;


  showAppModal: boolean = false;
  modalTitle: string = '';
  modalMessage: string = '';
  modalHeaderClass: string = 'modal-neutral-bg';
  closeModalCallback: (() => void) | null = null;


  constructor(private authService: AuthService, private router: Router) {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        if (event.navigationTrigger == 'popstate') {
          this.goBack();
        }
      }
    });
  }

  onRegister() {

    if (this.isSubmitting) {
      return;
    }

    this.isSubmitting = true;
    const roles: string[] = ['professor'];

    this.newUser = new NewUser(this.userName, this.email, this.password, roles);
    const observer: Observer<any> = {
      next: () => {
      },
      error: (err) => {
        console.error('Error al crear la cuenta:', err);
        this.isSubmitting = false;
        this.openErrorModal('Ha ocurrido un error al crear la cuenta.');
      },
      complete: () => {
        this.isSubmitting = false;
        this.openSuccessModal('Usuario creado correctamente.', () => {
          this.router.navigate(['/usuarios']);
        });
      }
    };

    this.authService.new(this.newUser).subscribe(observer);
  }


  openSuccessModal(message: string, onClose?: () => void) {
    this.modalTitle = 'Operación Exitosa';
    this.modalMessage = message;
    this.modalHeaderClass = 'modal-success-bg';
    this.closeModalCallback = onClose ?? null;
    this.showAppModal = true;
  }

  openErrorModal(message: string, onClose?: () => void) {
    this.modalTitle = 'Atención / Error';
    this.modalMessage = message;
    this.modalHeaderClass = 'modal-error-bg';
    this.closeModalCallback = onClose ?? null;
    this.showAppModal = true;
  }

  closeAppModal() {
    this.showAppModal = false;
    const cb = this.closeModalCallback;
    this.closeModalCallback = null;
    if (cb) {
      cb();
    }
  }

  
  goBack() {
    this.router.navigate(['/usuarios']);
  }
}

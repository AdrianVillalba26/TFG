import { Component, EventEmitter, HostListener, Input, OnInit, Output } from '@angular/core';
import { Router } from '@angular/router';
import { TokenService } from '../service/token.service';

@Component({
  selector: 'app-menu',
  templateUrl: './menu.component.html',
  styleUrls: ['./menu.component.css']
})
export class MenuComponent implements OnInit {

  @Input() showBackButton: boolean = true;
  @Input() mainPage: boolean = false;
  @Input() isPlayingWordle: boolean = false;
  @Output() backClicked = new EventEmitter<void>();

  isLogged = false;
  isAdmin = false;
  isProfessor = false;
  isStudent = false;

  mobilePhone: boolean = false;
  isMenuOpen: boolean = false;


  showAppModal: boolean = false;
  modalTitle: string = '';
  modalMessage: string = '';
  modalHeaderClass: string = 'modal-neutral-bg';
  confirmButtonText: string = 'Aceptar';
  confirmButtonClass: string = 'btn-danger';
  confirmModalCallback: (() => void) | null = null;
  userName: string = '';


  constructor(private tokenService: TokenService, private router: Router) { }

  ngOnInit(): void {

    this.mobilePhone = window.innerWidth < 768;

    if (this.tokenService.getToken()) {
      this.isLogged = true;
      this.userName = this.tokenService.getUserName() || '';
    }
    else
      this.isLogged = false;

    if (this.tokenService.getAuthorities().includes("ROLE_ADMIN"))
      this.isAdmin = true;
    if (this.tokenService.getAuthorities().includes("ROLE_PROFESSOR"))
      this.isProfessor = true;
    if (this.tokenService.getAuthorities().includes("ROLE_STUDENT"))
      this.isStudent = true;
  }

  toggleMenu(): void {
    this.isMenuOpen = !this.isMenuOpen;
  }


  onLogOut(): void {
    this.modalTitle = 'Confirmar cierre de sesión';
    this.modalMessage = '¿Está seguro de que desea cerrar sesión?';
    this.modalHeaderClass = 'modal-neutral-bg';
    this.confirmButtonText = 'Aceptar';
    this.confirmButtonClass = 'btn-danger';
    this.confirmModalCallback = () => {
      this.tokenService.logOut();
      this.isLogged = false;
      this.isAdmin = false;
      this.isProfessor = false;
      this.isStudent = false;
      this.userName = '';
      this.router.navigate(['/']);
    };
    this.showAppModal = true;
  }

  confirmAppModal(): void {
    const cb = this.confirmModalCallback;
    this.showAppModal = false;
    this.confirmModalCallback = null;
    if (cb) {
      cb();
    }
  }

  closeAppModal(): void {
    this.showAppModal = false;
    this.confirmModalCallback = null;
  }


  goBack() {
    this.backClicked.emit();
  }

  @HostListener('window:resize', [])
  onResize() {
    this.checkWindowSize();
  }

  private checkWindowSize() {
    this.mobilePhone = window.innerWidth < 768;
  }
}

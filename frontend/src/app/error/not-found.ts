
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { TokenService } from '../service/token.service';

@Component({
  selector: 'app-not-found',
  templateUrl: './not-found.html',
  styleUrls: ['./not-found.css']
})
export class NotFoundComponent implements OnInit {

  code: string = '404';
  title: string = 'Página no encontrada';
  message: string = 'La ruta a la que intentas acceder no existe o no está disponible.';
  buttonText: string = 'Volver a la página principal';
  private returnUrl?: string;
  private returnState?: { [key: string]: any };

  constructor(
    private tokenService: TokenService,
    private router: Router
  ) {}


  ngOnInit(): void {
    const state = history.state;
    if (state?.code) this.code = state.code;
    if (state?.title) this.title = state.title;
    if (state?.message) this.message = state.message;
    if (state?.buttonText) this.buttonText = state.buttonText;
    if (state?.returnUrl) this.returnUrl = state.returnUrl;
    if (state?.returnState) this.returnState = state.returnState;
  }


  goHome(): void {
    if (this.returnUrl) {
      this.router.navigate([this.returnUrl], this.returnState ? { state: this.returnState } : undefined);
      return;
    }

    if (!this.tokenService.getToken()) {
      this.router.navigate(['/']);
      return;
    }

    const roles = this.tokenService.getAuthorities();

    if (roles.includes('ROLE_ADMIN')) {
      this.router.navigate(['/usuarios']);
    } else if (roles.includes('ROLE_PROFESSOR') || roles.includes('ROLE_STUDENT')) {
      this.router.navigate(['/competiciones']);
    } else {
      this.router.navigate(['/']);
    }
  }
}



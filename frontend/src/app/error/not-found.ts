
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { TokenService } from '../service/token.service';

@Component({
  selector: 'app-not-found',
  templateUrl: './not-found.html',
  styleUrls: ['./not-found.css']
})
export class NotFoundComponent {

  constructor(
    private tokenService: TokenService,
    private router: Router
  ) {}

  goHome(): void {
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

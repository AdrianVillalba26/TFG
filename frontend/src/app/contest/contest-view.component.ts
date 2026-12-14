import { Component, Input, OnInit } from '@angular/core';
import { ContestService } from '../service/contest.service';
import { Contest } from '../models/contest';
import { ActivatedRoute, NavigationStart, Router } from '@angular/router';
import { TokenService } from '../service/token.service';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-contest-view',
  templateUrl: './contest-view.component.html',
  styleUrls: ['./contest-view.component.css']
})
export class ContestViewComponent implements OnInit {

  isProfessor: boolean = false;
  isStudent: boolean = false;

  professorName: string = '';

  studentFinished: boolean = false;
  studentPlaying: boolean = false;

  contest!: Contest;
  contestId: number = 0;
  contestFinished: boolean = false;
  contestStarted: boolean = false;
  hasWordles: boolean = false;

  competitionName: string = '';
  competitionId: number = 0;
  activeTab: string = '';


  showAppModal: boolean = false;
  modalTitle: string = '';
  modalMessage: string = '';
  modalHeaderClass: string = 'modal-success-bg';
  showQuestionModal: boolean = false;
  isRedirectModal: boolean = false;
  showRedirectButton: boolean = false;


  constructor(private contestService: ContestService, private route: ActivatedRoute, private router: Router, private tokenService: TokenService) {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        if (event.navigationTrigger == 'popstate') {
          this.goBack();
        }
      }
    });
  }

  ngOnInit(): void {
    this.activeTab = history.state.activeTab || 'info';
    this.competitionName = history.state.competitionName;
    this.professorName = history.state.professorName;
    this.competitionId = history.state.competitionId;
    this.contestId = Number(this.route.snapshot.paramMap.get('contestId'));
    this.isProfessor = this.tokenService.getAuthorities().includes('ROLE_PROFESSOR') ||
      this.tokenService.getAuthorities().includes('ROLE_ADMIN');
    this.isStudent = this.tokenService.getAuthorities().includes('ROLE_STUDENT');

    this.contestService.getContestById(this.contestId).subscribe({
      next: (cont) => {
        this.contest = cont;

        this.hasWordles = cont.wordlesLength.length > 0;

        const startDate = new Date(cont.startDate);
        const endDate = new Date(cont.endDate);
        const thisMoment = new Date();
        if (endDate < thisMoment)
          this.contestFinished = true;
        if (startDate <= thisMoment)
          this.contestStarted = true;

        this.checkIsFinished();
      },
      error: (e) => {
        console.error('Error obteniendo el concurso', e);
      }
    });
  }

  editContest() {
    this.router.navigate([Number(this.route.snapshot.paramMap.get('contestId')) + '/editarConcurso'], { state: { professorName: history.state.professorName, competitionName: this.competitionName, competitionId: this.competitionId } });
  }

  deleteContest() {
    this.showQuestionModal = true;
  }

  cancelDelete() {
    this.showQuestionModal = false;
  }

  confirmDeleteContest() {
    this.showQuestionModal = false;

    this.contestService.deleteContest(this.contestId).subscribe({
      next: () => {
        this.modalTitle = 'Operación Exitosa';
        this.modalMessage = 'Concurso eliminado con éxito';
        this.modalHeaderClass = 'modal-success-bg';
        this.isRedirectModal = true;
        this.showRedirectButton = true;
        this.showAppModal = true;
      },
      error: (err) => {
        console.error('Error al eliminar el concurso:', err);
        this.modalTitle = 'Atención / Error';
        this.modalMessage = 'Se ha producido un error al eliminar el concurso';
        this.modalHeaderClass = 'modal-error-bg';
        this.isRedirectModal = false;
        this.showRedirectButton = false;
        this.showAppModal = true;
      }
    });
  }

  closeAppModal () {
    this.showAppModal = false;
    this.showRedirectButton = false;
  }


  copyContest() {
    this.contestService.copyContest(this.contestId).subscribe({
      next: () => {
        this.modalTitle = 'Operación Exitosa';
        this.modalMessage = 'Concurso y wordles copiados correctamente';
        this.modalHeaderClass = 'modal-success-bg';
        this.isRedirectModal = false; 
        this.showRedirectButton = true; 
        this.showAppModal = true;
      },
      error: (e) => {
        console.error('Error copiando el concurso', e);
        this.modalTitle = 'Atención / Error';
        this.modalMessage = 'Se ha producido un error al copiar el concurso';
        this.modalHeaderClass = 'modal-error-bg';
        this.isRedirectModal = false;
        this.showRedirectButton = false;
        this.showAppModal = true;
      }
    });
  }

  checkIsFinished() {
    return firstValueFrom(this.contestService.getContestState(this.contest.id, this.tokenService.getUserName()!))
      .then((state) => {
        for (const game of state.games) {
          if (!game.finished) {
            this.studentFinished = false;
            this.studentPlaying = true;
            return;
          }
        }
        this.studentFinished = true;
        return;
      })
      .catch((e) => {
        console.error("Error obteniendo el estado", e);
        return 'ongoing';
      });
  }

  playWordle() {
    this.router.navigate(['/wordle'], {
      state: {
        contestId: this.contest.id,
        competitionName: this.competitionName,
        isProfessor: this.isProfessor,
        professorName: this.professorName,
        competitionId: this.competitionId
      }
    });
  }

  hasWordlesChange(value: boolean) {
    this.hasWordles = value;
  }

  navigateToCompetition() {
    this.router.navigate(['/competicion/' + this.competitionName], { state: { competitionId: this.competitionId, professorName: this.professorName } });
  }

  goBack() {
    this.router.navigate(['/competiciones'], { state: { professorName: this.professorName } });
  }


  closeSuccessModalAndRedirect() {
    this.showAppModal = false;
    this.showRedirectButton = false;
    this.navigateToCompetition(); 
  }

}
import { Component, OnInit } from '@angular/core';
import { Contest } from '../models/contest';
import { ActivatedRoute, NavigationStart, Router } from '@angular/router';
import { TokenService } from '../service/token.service';
import { ContestService } from '../service/contest.service';
import { CompetitionService } from '../service/competition.service';

@Component({
  selector: 'app-competition-view',
  templateUrl: './competition-view.component.html',
  styleUrls: ['./competition-view.component.css']
})
export class CompetitionViewComponent implements OnInit {

  isProfessor: boolean = false;
  professorName: string = '';

  competitionName: string = '';
  competitionId: number = 0;
  contests: Contest[] = [];

  activeTab: string = 'contests';

  isEditingName: boolean = false;
  tempCompetitionName: string = '';

  isModalOpen: boolean = false;


  showAppModal: boolean = false;
  modalTitle: string = '';
  modalMessage: string = '';
  modalHeaderClass: string = 'modal-success-bg';


  showQuestionModal: boolean = false;
  isRedirectModal: boolean = false;


  constructor(private route: ActivatedRoute, private tokenService: TokenService, private contestService: ContestService, private router: Router, private competitionService: CompetitionService) {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        if (event.navigationTrigger == 'popstate') {
          this.goBack();
        }
      }
    });
  }

  ngOnInit(): void {
    this.competitionName = this.route.snapshot.paramMap.get('competitionName') || '';
    this.competitionId = history.state.competitionId;
    this.professorName = history.state.professorName;
    this.isProfessor = this.tokenService.getAuthorities().includes('ROLE_PROFESSOR') ||
      this.tokenService.getAuthorities().includes('ROLE_ADMIN');
    this.loadContests();
  }

  loadContests() {
    this.contestService.getContestsByCompetition(this.competitionId).subscribe({
      next: (cont) => {
        this.contests = cont;
      },
      error: (e) => {
        console.error('Error obteniendo los concursos', e);
      }
    });
  }


  handleContestClose(message?: any) {
    this.isModalOpen = false;
    this.contests = [];
    this.loadContests();

    if (message && typeof message === 'string') {
      this.modalMessage = message;

      
      if (message.toLowerCase().includes('error')) {
        this.modalTitle = 'Atención / Error';
        this.modalHeaderClass = 'modal-error-bg';
      } else {
        this.modalTitle = 'Operación Exitosa';
        this.modalHeaderClass = 'modal-success-bg';
      }
      this.showAppModal = true;
    }
  }

  // --- Método para cerrar el modal genérico de aviso ---
  closeAppModal() {
    this.showAppModal = false;
  }


  startEditing() {
    this.tempCompetitionName = this.competitionName;
    this.isEditingName = true;
  }

  cancelEditing() {
    this.isEditingName = false;
  }

  saveName() {
    const newName = this.tempCompetitionName.trim();
    if (newName && newName !== this.competitionName)
      this.changeCompetitionName(newName);
    this.cancelEditing();
  }

  changeCompetitionName(newName: string) {
    this.competitionService.editCompetition(this.competitionId, newName).subscribe({
      next: () => {
        this.competitionName = newName;
      },
      error: (e) => {
        console.error('Error cambiando el nombre a la competición', e);
      }
    });
  }

  navigateToViewContest(contestId: number) {
    this.router.navigate(['/' + contestId + '/concurso'], { state: { competitionName: this.competitionName, competitionId: this.competitionId, professorName: this.professorName } });
  }


  askDeleteCompetition () {
    this.showQuestionModal = true;
  }

  cancelDelete() {
    this.showQuestionModal = false;
  }

  confirmDeleteCompetition() {
    this.showQuestionModal = false;

    this.competitionService.deleteCompetition(this.competitionId).subscribe({

      next: () => {
        this.modalTitle = 'Operación Exitosa';
        this.modalMessage = 'Competición eliminada con éxito';
        this.modalHeaderClass = 'modal-success-bg';
        this.isRedirectModal = true;
        this.showAppModal = true;
      },
      error: (err) => {
        console.error('Error al eliminar la competición', err);
        this.modalTitle = 'Atención / Error';
        this.modalMessage = 'Se ha producido un error al eliminar la competición';
        this.modalHeaderClass = 'modal-error-bg';
        this.isRedirectModal = false;
        this.showAppModal = true;
      }
    })
  }

  openCreateContest() {
    this.isModalOpen = true;
  }

  closeModal() {
    this.isModalOpen = false;
    this.contests = [];
    this.loadContests();
  }
  
  closeModalOnBackdropClick(event: MouseEvent) {
    if (event.target === event.currentTarget)
      this.closeModal();
  }

  goBack() {
    this.router.navigate(['/competiciones'], { state: { professorName: this.professorName } });
  }

  closeSuccessModalAndRedirect() {
    this.showAppModal = false;
    this.goBack();
  }
}

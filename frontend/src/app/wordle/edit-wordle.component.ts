import { Component, OnInit } from '@angular/core';
import { WordleService } from '../service/wordle.service';
import { ActivatedRoute, NavigationStart, Router } from '@angular/router';
import { TokenService } from '../service/token.service';
import { Contest } from '../models/contest';
import { ContestService } from '../service/contest.service';
import { Competition } from '../models/competition';
import { CompetitionService } from '../service/competition.service';

@Component({
  selector: 'app-edit-wordle',
  templateUrl: './edit-wordle.component.html',
  styleUrls: ['./edit-wordle.component.css']
})
export class EditWordleComponent implements OnInit {

  wordle: string = '';
  wordInitial: string = '';
  competitionWithContest: {
    competition: Competition;
    contests: {
      contest: Contest
    }[];
  }[] = [];
  contestsUse: Contest[] = [];

  professorName: string = '';


  showAppModal: boolean = false;
  modalTitle: string = '';
  modalMessage: string = '';
  modalHeaderClass: string = 'modal-neutral-bg';
  closeModalCallback: (() => void) | null = null;


  constructor(private wordleService: WordleService, private route: ActivatedRoute, private tokenService: TokenService, private competitionService: CompetitionService, private contestService: ContestService, private router: Router) {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        if (event.navigationTrigger == 'popstate') {
          this.goBack();
        }
      }
    });
  }

  ngOnInit(): void {
    this.wordle = this.route.snapshot.paramMap.get('wordle') || '';
    this.wordInitial = this.route.snapshot.paramMap.get('wordle') || '';
    if (this.tokenService.getAuthorities().includes("ROLE_PROFESSOR"))
      this.professorName = this.tokenService.getUserName()!;
    if (this.tokenService.getAuthorities().includes("ROLE_ADMIN"))
      this.professorName = history.state.professorName;

    this.competitionService.getCompetitionsByProfessor(this.professorName).subscribe({
      next: (competitions) => {
        competitions.forEach((competition) => {
          this.contestService.getContestsByCompetition(competition.id).subscribe({
            next: (contests) => {
              const now = new Date();
              const formattedContests = contests
                .filter((contest) => new Date(contest.endDate) > now)
                .map((contest) => ({ contest }));

              this.competitionWithContest.push({
                competition: competition,
                contests: formattedContests,
              });
            },
            error: (e) => {
              console.error('Error obteniendo los concursos', e);
            },
          });
        });
      },
      error: (e) => {
        console.error('Error obteniendo las competiciones', e);
      },
    });

    this.wordleService.getContestsIsUsed(this.wordle).subscribe({
      next: (contests) => {
        this.contestsUse = contests;
      },
      error: (e) => {
        console.error('Error obteniendo los concursos donde se utiliza el wordle', e);
      }
    })
  }

  isContestSelected(contest: Contest): boolean {
    return this.contestsUse.some((usedContest) => usedContest.id === contest.id);
  }

  toggleContestSelection(contest: Contest): void {
    const index = this.contestsUse.findIndex((usedContest) => usedContest.id === contest.id);
    if (index > -1) {
      this.contestsUse.splice(index, 1);
    } else {
      this.contestsUse.push(contest);
    }
  }

  updateWordle(): void {
    if (!this.wordle || this.wordle.trim() === '') {
      this.openErrorModal('La palabra del Wordle no puede estar vacía.');
      return;
    }

    this.wordleService.updateWordle(this.wordInitial, this.wordle.trim(), this.contestsUse).subscribe({
      next: () => {
        this.openSuccessModal('Wordle editado correctamente.', () => {
          this.router.navigate(['/wordles', this.professorName], { state: { professorName: this.professorName } });
        });
      },
      error: (e) => {
        console.error('Error editando el wordle', e);
        this.openErrorModal('Ha ocurrido un error al editar el wordle.');
      }
    });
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
    this.router.navigate(['/wordles', this.professorName], { state: { professorName: this.professorName } });
  }
}

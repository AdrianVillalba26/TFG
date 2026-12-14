import { Component, OnInit } from '@angular/core';
import { User } from '../models/user';
import { CompetitionService } from '../service/competition.service';
import { ActivatedRoute, NavigationStart, Router } from '@angular/router';

@Component({
  selector: 'app-student-list',
  templateUrl: './student-list.component.html',
  styleUrls: ['./student-list.component.css']
})
export class StudentListComponent implements OnInit {

  professorName: string = '';

  students: User[] = [];
  competitionId!: number;

  showModal: boolean = false;

  showAppModal: boolean = false;
  modalTitle: string = '';
  modalMessage: string = '';
  modalHeaderClass: string = 'modal-success-bg';


  constructor(private competitionService: CompetitionService, private router: Router, private route: ActivatedRoute) {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        if (event.navigationTrigger == 'popstate') {
          this.goBack();
        }
      }
    });
  }

  ngOnInit(): void {
    this.competitionId = history.state.competitionId;
    this.professorName = history.state.professorName;
    this.loadStudents();
  }

  loadStudents() {
    this.competitionService.getStudentsByCompetition(this.competitionId).subscribe({
      next: (stdts) => {
        this.students = stdts;
      },
      error: (error) => {
        console.error('Error consiguiendo los alumnos', error);
      }
    });
  }


  handleStudentClose(message?: any) {
    this.showModal = false;
    this.students = [];
    this.loadStudents();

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


  closeAppModal() {
    this.showAppModal = false;
  }


  openStudentModal(): void {
    this.showModal = true;
  }

  closeStudentModal(): void {
    this.showModal = false;
    this.students = [];
    this.loadStudents();
  }

  closeModalOnBackdropClick(event: MouseEvent) {
    if (event.target === event.currentTarget)
      this.closeStudentModal();
  }

  goBack() {
    this.router.navigate(['/competiciones'], { state: { professorName: this.professorName } });
  }
}

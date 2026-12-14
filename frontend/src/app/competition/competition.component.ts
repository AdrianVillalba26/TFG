import { Component, Input, EventEmitter, Output } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { CompetitionService } from '../service/competition.service';
import { Competition } from '../models/competition';
import { NavigationStart, Router } from '@angular/router';

@Component({
  selector: 'app-competition',
  templateUrl: './competition.component.html',
  styleUrls: ['./competition.component.css']
})
export class CompetitionComponent {

  @Input() professorName: string = '';
  @Output() competitionCreated = new EventEmitter<string>();
  @Output() competitionError = new EventEmitter<string>();

  competitionForm: FormGroup;

  
  constructor(private fb: FormBuilder, private competitionService: CompetitionService, private router: Router) {
    this.competitionForm = this.fb.group({
      competitionName: ['', Validators.required]
    });
    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        if (event.navigationTrigger == 'popstate') {
          this.goBack();
        }
      }
    });
  }

  onSubmit(): void {
    if (this.competitionForm.valid) {
      const newCompetition: Competition = this.competitionForm.value;
      this.competitionService.createCompetition(newCompetition, this.professorName).subscribe({
        next: (res) => {
          console.log('Competición creada:', res);
          this.competitionForm.reset();
          this.competitionCreated.emit('Competición creada con éxito.');
        },
        error: (err) => {
          console.error('Error al crear la competición:', err);
          this.competitionError.emit('Hubo un error al crear la competición.');
        },
      });
    }
  }


  goBack() {
    this.router.navigate(['/competiciones']);
  }
}

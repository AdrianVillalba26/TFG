import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { ContestService } from '../service/contest.service';
import { Contest } from '../models/contest';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { NavigationStart, Router } from '@angular/router';

@Component({
  selector: 'app-contest',
  templateUrl: './contest.component.html',
  styleUrls: ['./contest.component.css']
})
export class ContestComponent implements OnInit {

  @Input() competitionId!: number;
  @Output() close = new EventEmitter<string | void>();

  contestForm!: FormGroup;

  constructor(private fb: FormBuilder, private contestService: ContestService, private router: Router) {
    this.contestForm = this.fb.group({
      contestName: ['', Validators.required],
      startDate: ['', Validators.required],
      endDate: ['', Validators.required]
    });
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
    if (!this.competitionId) {
      console.error('No se encontró la competición');
    }
  }

  createContest(): void {
    if (this.contestForm.invalid) return;

    const newContest: Contest = {
      ...this.contestForm.value,
      startDate: new Date(this.contestForm.value.startDate),
      endDate: new Date(this.contestForm.value.endDate)
    };

    if (newContest.startDate >= newContest.endDate) {
      this.close.emit('Error: La fecha de inicio es posterior a la de finalización');
      return;
    }

    this.contestService.createContest(newContest, this.competitionId).subscribe({
      next: () => {
        this.contestForm.reset();
        this.close.emit('Concurso creado con éxito');
      },
      error: (err) => {
        console.error('Error al crear concurso', err);
        this.close.emit('Error al crear el concurso');
      }  
    });
  }

  goBack() {
    this.router.navigate(['/competiciones']);
  }
}

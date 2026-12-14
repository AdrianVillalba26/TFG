import { Component, Input, EventEmitter, Output } from '@angular/core';
import { WordleService } from '../service/wordle.service';
import { ActivatedRoute, NavigationStart, Router } from '@angular/router';
import { TokenService } from '../service/token.service';

@Component({
  selector: 'app-wordle',
  templateUrl: './wordle.component.html',
  styleUrls: ['./wordle.component.css']
})
export class WordleComponent {

  @Input() folderId!: number;
  @Input() professorName!: string;
  @Output() wordlesCreated = new EventEmitter<void>();

  wordles: string[] = [''];


  showAppModal: boolean = false;
  modalTitle: string = '';
  modalMessage: string = '';
  modalHeaderClass: string = 'modal-neutral-bg';
  closeModalCallback: (() => void) | null = null;

  showSpaceConfirmModal: boolean = false;
  spaceConfirmMessage: string = '';
  pendingSpaceIndexes: number[] = [];
  pendingLongWordWarning: boolean = false;


  constructor(private wordleService: WordleService, private route: ActivatedRoute, private router: Router, private tokenService: TokenService) {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        if (event.navigationTrigger == 'popstate') {
          this.goBack();
        }
      }
    });
  }

  addWordle() {
    if (this.wordles.length < 10) {
      this.wordles.push('');
    }
  }

  removeWordle(index: number) {
    this.wordles.splice(index, 1);
  }

  trackByIndex(index: number): number {
    return index;
  }

  createWordles() {
    const posMoreThanOneWord: number[] = []
    let moreThanTen: boolean = false;

    for (let i = 0; i < this.wordles.length; i++) {
      const word = this.wordles[i];
      if (word.trim() == "") {
        this.openErrorModal('No se puede guardar un wordle vacío');
        return;
      }
      if (word.trim().split(/\s+/).length > 1) {
        posMoreThanOneWord.push(i);
      } 
      if (word.trim().length >= 10)
        moreThanTen = true;
    }

    if (posMoreThanOneWord.length > 0) {
      this.pendingSpaceIndexes = posMoreThanOneWord;
      this.pendingLongWordWarning = moreThanTen;
      this.spaceConfirmMessage = `No se puede guardar un Wordle con espacios, se procederá a unir las palabras`;
      this.showSpaceConfirmModal = true;
      return;

    }

    this.executeSaveWordles(moreThanTen);
  }

  cancelSpaceConfirm() {
    this.showSpaceConfirmModal = false;
    this.pendingSpaceIndexes = [];
    this.pendingLongWordWarning = false;
  }

  confirmJoinAndSave() {
    this.showSpaceConfirmModal = false;
    this.pendingSpaceIndexes.forEach((pos) => {
      this.wordles[pos] = this.wordles[pos].replace(/\s+/g, '');
    });
    const warnLong = this.pendingLongWordWarning;
    this.pendingSpaceIndexes = [];
    this.pendingLongWordWarning = false;
    this.executeSaveWordles(warnLong);
  }

  private executeSaveWordles(showLongWarningAfterSave: boolean) {
    this.wordleService.saveWordles(this.wordles, 0, this.professorName, this.folderId).subscribe({
      next: () => {
        const baseMsg = 'Wordles creados correctamente.';
        const longMsg =
          ' Las palabras demasiado largas pueden afectar la visualización en dispositivos móviles. Se recomienda usar palabras de hasta 10 caracteres.';
        this.openSuccessModal(
          showLongWarningAfterSave ? baseMsg + longMsg : baseMsg,
          () => {
            this.wordlesCreated.emit();
            this.goBack();
          }
        );
      },
      error: (e) => {
        console.error('Error guardando los wordle', e);
        this.openErrorModal('Ha ocurrido un error al guardar los wordles.');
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
    this.router.navigate(['/wordles'], { state: { professorName: this.professorName } });
  }
}

import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { WordleService } from '../service/wordle.service';
import { ActivatedRoute } from '@angular/router';
import { TokenService } from '../service/token.service';
import { ContestService } from '../service/contest.service';
import { Folder } from '../models/folder';
import { forkJoin } from 'rxjs';

@Component({
  selector: 'app-show-wordles',
  templateUrl: './show-wordles.component.html',
  styleUrls: ['./show-wordles.component.css']
})
export class ShowWordlesComponent implements OnInit {

  @Input() randomMode: boolean = false;
  @Input() accentMode: boolean = false;
  @Input() contestFinished: boolean = false;
  @Input() professorName: string = '';

  @Output() hasWordles = new EventEmitter<any>();

  contestId: number = 0;

  wordles: string[] = [];
  selectedWordles: string[] = [];

  showAddModal = false;
  wordlesToAddSelection: string[] = [];

  editingWordle: string | null = null;
  editedValue: string = '';

  isModifyingOrder: boolean = false;
  initialWordleList: string[] = [];

  isCreatingNewWordle = false;
  newWordleValue = '';

  availableRootWordles: string[] = [];
  folders: Folder[] = [];
  foldersWithOutWordles: Folder[] = [];
  currentSelectedFolderId: string | number | null = 0;


  showAppModal: boolean = false;
  modalTitle: string = '';
  modalMessage: string = '';
  modalHeaderClass: string = 'modal-neutral-bg'; 
  isRedirectModal: boolean = false;
  showDeleteWordleModal: boolean = false;


  constructor(private wordleService: WordleService, private route: ActivatedRoute, private tokenService: TokenService, private contestService: ContestService) { }


  closeAppModal() {
    this.showAppModal = false;
  }


  ngOnInit(): void {
    this.contestId = Number(this.route.snapshot.paramMap.get('contestId'));
    this.loadContestWordles();
  }

  loadContestWordles() {
    this.wordleService.getWordlesByContest(this.contestId).subscribe({
      next: (wordleList) => {
        this.wordles = wordleList.map(w => w.word);
        this.checkHasWordles();
      },
      error: (e) => {
        console.error('Error obteniendo los wordles', e);
      }
    });
  }

  loadModalData(): void {

    forkJoin({
      rootWordlesRaw: this.wordleService.getWordlesByProfessor(this.professorName),
      rootFoldersRaw: this.wordleService.getFoldersByProfessor(this.professorName)
    }).subscribe({
      next: ({ rootWordlesRaw, rootFoldersRaw }) => {
        this.availableRootWordles = rootWordlesRaw
          .map(w => w.word)
          .filter(word => !this.wordles.includes(word))
          .sort((a, b) => a.localeCompare(b));

        this.folders = deepCopyFolders(rootFoldersRaw);
        this.deleteWordlesInFolder(rootFoldersRaw);
        this.folders.forEach(folder => sortWordlesInFolder(folder));
      },
      error: (e) => {
        console.error('Error obteniendo datos para modal', e);
        this.availableRootWordles = [];
        this.folders = [];
      }
    });
  }

  toggleSelection(wordle: string) {
    if (this.editingWordle) {
      return;
    }

    const index = this.selectedWordles.indexOf(wordle);
    if (index > -1) {
      this.selectedWordles.splice(index, 1);
    } else {
      this.selectedWordles.push(wordle);
    }
  }

  isSelected(wordle: string): boolean {
    if (this.editingWordle === wordle) {
      return false;
    }
    return this.selectedWordles.includes(wordle);
  }

  editWordle() {
    if (this.selectedWordles.length === 1) {
      const wordleToEdit = this.selectedWordles[0];
      this.editingWordle = wordleToEdit;
      this.editedValue = wordleToEdit;
      this.selectedWordles = [];
    }
  }

  saveEdit() {
    if (!this.editingWordle) return;

    const originalWordle = this.editingWordle;
    const newValue = this.editedValue.trim();

    if (newValue === '' || newValue === originalWordle) {
      this.cancelEdit();
      return;
    }

    if (this.wordles.some(w => w === newValue && w !== originalWordle) || this.availableRootWordles.some(w => w === newValue && w !== originalWordle)) {
      this.modalTitle = 'Atención / Error';
      this.modalMessage = `El wordle "${newValue}" ya existe en la lista`;
      this.modalHeaderClass = 'modal-error-bg';
      this.isRedirectModal = false;
      this.showAppModal = true;
      return;
    }

    this.wordleService.editWordle(originalWordle, newValue).subscribe({
      next: () => {
        const index = this.wordles.indexOf(originalWordle);
        if (index > -1) {
          this.wordles[index] = newValue;
        }
        this.cancelEdit();
      },
      error: (e) => {
        console.error('Error al actualizar el wordle en el backend', e);
      }
    });
  }

  cancelEdit() {
    this.editingWordle = null;
    this.editedValue = '';
  }

  deleteWordle() {
    if (this.editingWordle) return;

    if (this.selectedWordles.length > 0) {
      this.showDeleteWordleModal = true;
    }
  }

  cancelDeleteWordles() {
    this.showDeleteWordleModal = false;
  }

  confirmDeleteWordles() {
    this.showDeleteWordleModal = false;

    this.contestService.deleteWordlesInContest(this.contestId, this.selectedWordles).subscribe({
      next: () => {
        this.wordles = this.wordles.filter(w => !this.selectedWordles.includes(w));
        this.selectedWordles = [];
        this.checkHasWordles();
      },
      error: (e) => {
        console.error('Error eliminando los wordles', e);
        this.modalTitle = 'Atención / Error';
        this.modalMessage = 'Se ha producido un error al eliminar los wordles';
        this.modalHeaderClass = 'modal-error-bg';
        this.isRedirectModal = false;
        this.showAppModal = true;
      }
    });
  }

  startModifyOrder() {
    this.isModifyingOrder = true;
    this.initialWordleList = [...this.wordles];
  }

  cancelModifyOrder() {
    this.wordles = this.initialWordleList;
    this.isModifyingOrder = false;
  }

  moveUp(index: number) {
    if (index > 0)
      [this.wordles[index - 1], this.wordles[index]] = [this.wordles[index], this.wordles[index - 1]];
  }

  moveDown(index: number) {
    if (index < this.wordles.length - 1)
      [this.wordles[index], this.wordles[index + 1]] = [this.wordles[index + 1], this.wordles[index]];
  }

  saveOrder() {
    this.contestService.changeWordlesPosition(this.contestId, this.wordles).subscribe({
      next: () => {
        this.modalTitle = 'Operación Exitosa';
        this.modalMessage = 'Orden correctamente modificado';
        this.modalHeaderClass = 'modal-success-bg';
        this.isRedirectModal = false;
        this.showAppModal = true;
        this.isModifyingOrder = false;
      },
      error: (e) => {
        console.error('Error modificando el orden', e);
        this.modalTitle = 'Atención / Error';
        this.modalMessage = 'Error al modificar el orden';
        this.modalHeaderClass = 'modal-error-bg';
        this.isRedirectModal = false;
        this.showAppModal = true;
      }
    });
  }

  randomModeChanged() {
    this.contestService.editRandomMode(this.randomMode, this.contestId).subscribe({
      next: (mode) => {
        this.modalTitle = 'Aviso';
        this.modalMessage = mode ? 'Modo aleatorio activado' : 'Modo aleatorio desactivado';
        this.modalHeaderClass = 'modal-neutral-bg';
        this.isRedirectModal = false;
        this.showAppModal = true;
      },
      error: (e) => {
        console.error('Error modificando el modo de juego', e);
        this.modalTitle = 'Atención / Error';
        this.modalMessage = 'Error al modificar el modo aleatorio';
        this.modalHeaderClass = 'modal-error-bg';
        this.isRedirectModal = false;
        this.showAppModal = true;
      }
    })
  }

  accentModeChanged() {
    this.contestService.editAccentMode(this.accentMode, this.contestId).subscribe({
      next: (mode) => {
        this.modalTitle = 'Aviso';
        this.modalMessage = mode ? 'Modo tildes activado' : 'Modo tildes desactivado';
        this.modalHeaderClass = 'modal-neutral-bg';
        this.isRedirectModal = false;
        this.showAppModal = true;
      },
      error: (e) => {
        console.error('Error modificando el modo de juego', e);
        this.modalTitle = 'Atención / Error';
        this.modalMessage = 'Error al modificar el modo tildes';
        this.modalHeaderClass = 'modal-error-bg';
        this.isRedirectModal = false;
        this.showAppModal = true;
      }
    })
  }

  openAddModal() {
    if (this.editingWordle) return;

    this.wordlesToAddSelection = [];
    this.isCreatingNewWordle = false;
    this.newWordleValue = '';
    this.loadModalData();
    this.showAddModal = true;
  }

  closeModal() {
    this.showAddModal = false;
    this.wordlesToAddSelection = [];
    this.isCreatingNewWordle = false;
    this.newWordleValue = '';
    this.currentSelectedFolderId = 0;
  }

  toggleWordleToAdd(wordle: string) {
    if (this.isCreatingNewWordle) return;

    const index = this.wordlesToAddSelection.indexOf(wordle);
    if (index > -1) {
      this.wordlesToAddSelection.splice(index, 1);
    } else {
      this.wordlesToAddSelection.push(wordle);
    }
  }

  isWordleToAddSelected(wordle: string) {
    if (this.isCreatingNewWordle) return false;
    return this.wordlesToAddSelection.includes(wordle);
  }

  saveNewWordles() {
    if (this.wordlesToAddSelection.length > 0 || !this.isCreatingNewWordle) {
      this.contestService.addWordlesToContest(this.contestId, this.wordlesToAddSelection).subscribe({
        next: () => {
          this.wordles = [...this.wordles, ...this.wordlesToAddSelection];
          this.closeModal();
          this.selectedWordles = [];
          this.checkHasWordles();
        },
        error: (e) => {
          console.error('Error guardando los wordles', e);
        }
      });
    } else {
      this.closeModal();
    }
  }

  startCreateNewWordle() {
    this.isCreatingNewWordle = true;
    this.newWordleValue = '';
    this.wordlesToAddSelection = [];
  }

  cancelCreateNewWordle() {
    this.isCreatingNewWordle = false;
    this.currentSelectedFolderId = 0;
    this.newWordleValue = '';
  }

  saveCreatedWordle() {

    let newWordle = this.newWordleValue.trim();

    if (newWordle === '') {
      this.modalTitle = 'Atención / Error';
      this.modalMessage = 'El nombre del wordle no puede estar vacío.';
      this.modalHeaderClass = 'modal-error-bg';
      this.isRedirectModal = false;
      this.showAppModal = true;
      return;
    }

    const moreThanOneWord = this.newWordleValue.trim().split(/\s+/).length > 1;

    if (moreThanOneWord) {
      const newWordleNoSpaces = newWordle.replace(/\s+/g, '');
      
      newWordle = newWordleNoSpaces;
    }

    if (newWordle.length >= 10) {
      this.modalTitle = 'Atención / Error';
      this.modalMessage = 'El nombre del wordle tiene que ser más corto o no es válido.';
      this.modalHeaderClass = 'modal-error-bg';
      this.isRedirectModal = false;
      this.showAppModal = true;
      return;
    }

    // Si ya existe, bloqueamos la creación y mostramos un error
    if (this.wordles.includes(newWordle.toUpperCase()) || this.availableRootWordles.includes(newWordle.toUpperCase())) {
      this.modalTitle = 'Atención / Error';
      this.modalMessage = `El wordle "${newWordle}" ya existe. No se puede crear uno duplicado.`;
      this.modalHeaderClass = 'modal-error-bg';
      this.isRedirectModal = false;
      this.showAppModal = true;
      return;
    }

    this.executeSaveWordle(newWordle);
  }
  
  private executeSaveWordle(wordle: string) {
    this.wordleService.saveWordles([wordle], 0, this.professorName, Number(this.currentSelectedFolderId)).subscribe({
      next: () => {
        this.isCreatingNewWordle = false;
        this.newWordleValue = '';
        this.loadModalData();
        this.loadContestWordles();
      },
      error: (e) => {
        console.error('Error al crear el nuevo wordle en el backend', e);
        this.modalTitle = 'Atención / Error';
        this.modalMessage = 'Se ha producido un error al guardar el wordle.';
        this.modalHeaderClass = 'modal-error-bg';
        this.isRedirectModal = false;
        this.showAppModal = true;
      }
    });
  }
  

  onModalContentClick(event: MouseEvent) {
    event.stopPropagation();
  }

  deleteWordlesInFolder(folders: Folder[]) {
    folders.forEach(folder => {
      folder.wordles = [];

      if (folder.folders.length > 0)
        this.deleteWordlesInFolder(folder.folders);
    })

    this.foldersWithOutWordles = folders;
  }

  onFolderSelected(folderId: number) {
    console.log(folderId);
  }

  handleFolderSelection(folderId: number | string | null): void {
    this.currentSelectedFolderId = folderId;
  }

  checkHasWordles() {
    this.hasWordles.emit(this.wordles.length > 0);
  }
}

function sortWordlesInFolder(folder: Folder) {
  folder.wordles.sort((a, b) => a.word.localeCompare(b.word));
  folder.folders.forEach(subFolder => sortWordlesInFolder(subFolder));
}

function deepCopyFolders(folders: Folder[]): Folder[] {
  return folders.map(folder => ({
    ...folder,
    wordles: [...folder.wordles],
    folders: deepCopyFolders(folder.folders)
  }));
}
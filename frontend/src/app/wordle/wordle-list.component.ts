import { Component, HostListener, OnInit } from '@angular/core';
import { Wordle } from '../models/wordle';
import { WordleService } from '../service/wordle.service';
import { TokenService } from '../service/token.service';
import { ActivatedRoute, NavigationStart, Router } from '@angular/router';
import { Folder } from '../models/folder';

@Component({
  selector: 'app-wordle-list',
  templateUrl: './wordle-list.component.html',
  styleUrls: ['./wordle-list.component.css']
})
export class WordleListComponent implements OnInit {

  professorName: string = '';
  isAdmin: boolean = false;

  wordleList: Wordle[] = [];
  folderList: Folder[] = [];

  isExpanded: boolean[] = [];

  selectedFolders: number[] = [];
  selectedWordles: number[] = [];

  canCreateWordle: boolean = true;
  canEditWordle: boolean = false;
  canCreateFolder: boolean = true;
  canEditFolder: boolean = false;
  canMoveWordle: boolean = false;
  canDeleteWordle: boolean = false;

  isCreatingFolder: boolean = false;
  folderName: string = '';

  folderOptions: Folder[] = [];
  dropdownVisible: boolean = false;

  modalVisible: boolean = false;


  showAppModal: boolean = false;
  modalTitle: string = '';
  modalMessage: string = '';
  modalHeaderClass: string = 'modal-neutral-bg';

  showDeleteConfirmModal: boolean = false;
  deleteConfirmMessage: string = '';


  constructor(private wordleService: WordleService, private tokenService: TokenService, private router: Router, private route: ActivatedRoute) {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationStart) {
        if (event.navigationTrigger == 'popstate') {
          this.goBack();
        }
      }
    });
  }

  ngOnInit() {
    this.route.paramMap.subscribe((params) => {
      const routeProfessor = this.route.snapshot.paramMap.get('professorName');
      const authorities = this.tokenService.getAuthorities();
      const currentUser = this.tokenService.getUserName()!;

      this.isAdmin = authorities.includes("ROLE_ADMIN");

      if (routeProfessor) {
        if (!this.isAdmin && authorities.includes("ROLE_PROFESSOR") && routeProfessor !== currentUser) {
          this.router.navigate(['/wordles', currentUser]);
          return;
        }
        this.professorName = routeProfessor;
      } else if (this.isAdmin) {
        this.professorName = history.state?.professorName || '';
        if (!this.professorName) {
          this.router.navigate(['/usuarios']);
          return;
        }
      } else if (authorities.includes("ROLE_PROFESSOR")) {
        this.professorName = currentUser;
      }

      this.loadProfessorData();
    });
  }

  loadProfessorData(): void {
    this.folderList = [];
    this.wordleList = [];
    this.isExpanded = [];

    this.wordleService.getFoldersByProfessor(this.professorName).subscribe({
      next: (folders) => {
        this.folderList = folders;
        this.folderList.forEach((folder) => {
          sortWordlesInFolder(folder);
          this.isExpanded.push(false);
        });
      },
      error: (e) => {
        console.error('Error obteniendo las carpetas', e);
        if (e.status === 404 || e.status === 400) {
          this.redirectToErrorPage(`No se ha encontrado el profesor "${this.professorName}".`);
        } else {
          this.openErrorModal('No se han podido obtener las carpetas.');
        }
      }
    });

    this.wordleService.getWordlesByProfessor(this.professorName).subscribe({
      next: (wordles) => {
        this.wordleList = wordles.sort((a, b) => a.word.localeCompare(b.word));
      },
      error: (e) => {
        console.error('Error obteniendo los wordles', e);
        if (e.status === 404 || e.status === 400) {
          this.redirectToErrorPage(`No se ha encontrado el profesor "${this.professorName}".`);
        } else {
          this.openErrorModal('No se han podido obtener los wordles.');
        }
      }
    });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: Event) {
    const targetElement = event.target as HTMLElement;

    if (!targetElement.closest('.wordle-list') && !targetElement.closest('.button-group')) {
      this.deselectAll();
    }
  }

  deselectAll() {
    this.isCreatingFolder = false;
    this.selectedFolders = [];
    this.selectedWordles = [];
    this.updateButtonStates();
  }

  toggleFolderSelection(index: number) {
    const selectedIndex = this.selectedFolders.indexOf(index);
    if (selectedIndex === -1) {
      this.selectedFolders.push(index);
    } else {
      this.selectedFolders.splice(selectedIndex, 1);
    }
    this.updateButtonStates();
  }

  toggleWordleSelection(index: number) {
    const selectedIndex = this.selectedWordles.indexOf(index);
    if (selectedIndex === -1) {
      this.selectedWordles.push(index);
    } else {
      this.selectedWordles.splice(selectedIndex, 1);
    }
    this.updateButtonStates();
  }

  toggleFolderExpansion(index: number) {
    this.isExpanded[index] = !this.isExpanded[index];
  }

  updateButtonStates(): void {
    this.canCreateWordle = this.selectedWordles.length == 0 && this.selectedFolders.length == 0;
    this.canEditWordle = this.selectedWordles.length == 1 && this.selectedFolders.length == 0;
    this.canCreateFolder = this.selectedWordles.length == 0 && this.selectedFolders.length == 0;
    this.canEditFolder = this.selectedFolders.length == 1;
    this.canMoveWordle = this.selectedWordles.length > 0 && this.selectedFolders.length == 0 && this.folderList.length > 0;
    this.canDeleteWordle = this.selectedWordles.length > 0 || this.selectedFolders.length > 0;
  }

  editWordle() {
    if (this.selectedWordles.length === 1) {
      const selectedIndex = this.selectedWordles[0];
      const selectedWordle = this.wordleList[selectedIndex];
      this.router.navigate([`/${selectedWordle.word}/editarWordle`], { state: { professorName: this.professorName } });
    }
  }

  createFolderPushed() {
    this.isCreatingFolder = true;
  }

  createFolder() {
    if (this.folderName && this.folderName.trim().length > 0) {
      this.wordleService.createFolder(this.folderName, this.professorName).subscribe({
        next: () => {
          this.ngOnInit();
          this.openSuccessModal('La carpeta se ha creado correctamente.');
        },
        error: (e) => {
          console.error('Error creando la carpeta', e);
          this.openErrorModal('No se ha podido crear la carpeta');
        }
      });
      this.isCreatingFolder = false;
      this.folderName = '';
    }
  }

  moveWordle() {
    if (this.dropdownVisible) {
      this.dropdownVisible = false;
      return;
    }
    this.wordleService.getFoldersByProfessor(this.professorName).subscribe({
      next: (folders) => {
        this.folderOptions = folders;
      },
      error: (e) => {
        console.error('Error obteniendo las carpetas', e);
        this.openErrorModal('No se han podido obtener las carpetas.');
      }
    });
    this.dropdownVisible = true;
  }

  selectFolderToMove(folder: Folder) {
    const folderId = folder.name === '...' ? 0 : folder.id;
    const selectedWordleNames = this.selectedWordles.map(
      (index) => this.wordleList[index].word
    );
    this.wordleService.moveToFolder(folderId, selectedWordleNames).subscribe({
      next: () => {
        console.log('Wordles movidos correctamente');
        this.ngOnInit();
        this.openSuccessModal('Los wordles se han movido correctamente.');
      },
      error: (e) => {
        console.error('Error moviendo los wordle', e);
        this.openErrorModal('No se han podido mover los wordles seleccionados.')
      }
    });
    this.dropdownVisible = false;
    this.ngOnInit();
  }

  deleteWordleAndFolder() {
    console.log('Pulsado borrar. Wordles:', this.selectedWordles, 'Carpetas:', this.selectedFolders);
    if (this.selectedWordles.length === 0 && this.selectedFolders.length === 0) {
      return;
    }

    const hasFolders = this.selectedFolders.length > 0;
    const hasWordles = this.selectedWordles.length > 0;

    if (hasFolders && hasWordles) {
      this.deleteConfirmMessage = '¿Estás seguro de que deseas eliminar las carpetas y wordles seleccionados?';
    } else if (hasFolders) {
      this.deleteConfirmMessage = this.selectedFolders.length === 1
        ? '¿Estás seguro de que deseas eliminar la carpeta seleccionada?'
        : '¿Estás seguro de que deseas eliminar las carpetas seleccionadas?';
    } else {
      this.deleteConfirmMessage = this.selectedWordles.length === 1
        ? '¿Estás seguro de que deseas eliminar el wordle seleccionado?'
        : '¿Estás seguro de que deseas eliminar los wordles seleccionados?';
    }

    this.showDeleteConfirmModal = true;
  }

  cancelDeleteConfirm() {
    this.showDeleteConfirmModal = false;
    this.deleteConfirmMessage = '';
  }

  confirmDeleteWordleAndFolder() {
    this.showDeleteConfirmModal = false;

    const selectedWordle = this.selectedWordles.map(
      (index) => this.wordleList[index]
    );

    const selectedFolderIds = this.selectedFolders.map(
      (index) => this.folderList[index].id
    );

    if (selectedFolderIds.length > 0) {
      this.wordleService.deleteFolders(selectedFolderIds).subscribe({
        next: () => {
          this.selectedFolders = [];
          this.updateButtonStates();
          this.ngOnInit();
          this.openSuccessModal('Las carpetas se han eliminado correctamente.');
        },
        error: (err) => {
          console.error('Error al eliminar las carpetas:', err);
          this.openErrorModal('Ha ocurrido un error al eliminar las carpetas.');
        }
      });
    }

    if (selectedWordle.length > 0) {
      this.wordleService.deleteWordles(selectedWordle).subscribe({
        next: () => {
          this.selectedWordles = [];
          this.updateButtonStates();
          this.ngOnInit();
          this.openSuccessModal('Los wordles se han eliminado correctamente.');
        },
        error: (err) => {
          console.error('Error al eliminar los wordles:', err);
          this.openErrorModal('Ha ocurrido un error al eliminar los wordles.');
        }
      });
    }

  }

  openSuccessModal(message: string) {
    this.modalTitle = 'Operación Exitosa';
    this.modalMessage = message;
    this.modalHeaderClass = 'modal-success-bg';
    this.showAppModal = true;
  }

  openErrorModal(message: string) {
    this.modalTitle = 'Atención / Error';
    this.modalMessage = message;
    this.modalHeaderClass = 'modal-error-bg';
    this.showAppModal = true;
  }

  closeAppModal() {
    this.showAppModal = false;
  }


  createWordle() {
    this.modalVisible = true;
  }

  closeModal() {
    this.modalVisible = false;
    this.ngOnInit();
  }

  goBack() {
    if (this.isAdmin)
      this.router.navigate(['/usuarios']);
    else
      this.router.navigate(['/competiciones']);
  }


  private redirectToErrorPage(
  message: string,
  code: string = '404',
  title: string = 'Profesor no encontrado'
): void {
  this.router.navigate(['/error'], {
    state: {
      code,
      title,
      message,
      buttonText: this.isAdmin ? 'Volver a usuarios' : 'Volver a la página principal',
      returnUrl: this.isAdmin ? '/usuarios' : '/competiciones'
    }
  });
}

}

function sortWordlesInFolder(folder: Folder) {
  folder.wordles.sort((a, b) => a.word.localeCompare(b.word));
  folder.folders.forEach(subFolder => sortWordlesInFolder(subFolder));
}



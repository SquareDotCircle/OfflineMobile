import {makeAutoObservable, runInAction} from 'mobx';

/**
 * UI Store
 * 
 * Manages UI state including:
 * - Loading indicators
 * - Error messages
 * - Modals/sheets visibility
 * - Theme
 */

class UIStore {
  // Loading states
  isLoading: boolean = false;
  loadingMessage: string = '';

  // Error handling
  error: string | null = null;
  errorDetails: string | null = null;

  // Bottom sheets
  isModelPickerVisible: boolean = false;
  isSettingsSheetVisible: boolean = false;
  isArticlesSheetVisible: boolean = false;

  // Theme
  isDarkMode: boolean = false;

  constructor() {
    makeAutoObservable(this);
  }

  /**
   * Set loading state
   */
  setLoading(isLoading: boolean, message: string = ''): void {
    runInAction(() => {
      this.isLoading = isLoading;
      this.loadingMessage = message;
    });
  }

  /**
   * Set error
   */
  setError(error: string | null, details: string | null = null): void {
    runInAction(() => {
      this.error = error;
      this.errorDetails = details;
    });
  }

  /**
   * Clear error
   */
  clearError(): void {
    runInAction(() => {
      this.error = null;
      this.errorDetails = null;
    });
  }

  /**
   * Toggle model picker
   */
  toggleModelPicker(): void {
    runInAction(() => {
      this.isModelPickerVisible = !this.isModelPickerVisible;
    });
  }

  /**
   * Toggle settings sheet
   */
  toggleSettingsSheet(): void {
    runInAction(() => {
      this.isSettingsSheetVisible = !this.isSettingsSheetVisible;
    });
  }

  /**
   * Toggle articles sheet
   */
  toggleArticlesSheet(): void {
    runInAction(() => {
      this.isArticlesSheetVisible = !this.isArticlesSheetVisible;
    });
  }

  /**
   * Toggle theme
   */
  toggleTheme(): void {
    runInAction(() => {
      this.isDarkMode = !this.isDarkMode;
    });
  }
}

export const uiStore = new UIStore();


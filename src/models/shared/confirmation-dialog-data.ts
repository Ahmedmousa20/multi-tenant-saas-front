export class ConfirmationDialogData {
  title?: string;
  declare icon: 'warning' | 'info';
  declare messages: string[];
  confirmText?: string;
  cancelText?: string;
}

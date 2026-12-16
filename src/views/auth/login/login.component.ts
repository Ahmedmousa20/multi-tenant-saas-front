import { PasswordModule } from 'primeng/password';
import { InputTextModule } from 'primeng/inputtext';
import { Component, inject, OnInit } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '@/services/auth/auth.service';
import { Router } from '@angular/router';
import { CookieService } from '@/services/shared/cookie.service';
import { COOKIE_ENUM } from '@/enums/cookie-enum';
import { StoreInfoService } from '@/services/store/store-info.service';
import { homeUrlFor } from '@/guards/home-url';

// One login page for everyone on the admin host: the platform owner, merchants and their staff
@Component({
  selector: 'app-login',
  imports: [InputTextModule, ReactiveFormsModule, TranslatePipe, PasswordModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss',
})
export class LoginComponent implements OnInit {
  declare loginForm: FormGroup;
  fb = inject(FormBuilder);
  authService = inject(AuthService);
  router = inject(Router);
  cookieService = inject(CookieService);
  storeInfoService = inject(StoreInfoService);

  get usernameControl() {
    return this.loginForm.get('user_name');
  }

  get passwordControl() {
    return this.loginForm.get('password');
  }

  // The merchant login shows the brand of the store
  get brandName(): string | null {
    return this.storeInfoService.info.brand_name;
  }

  ngOnInit() {
    this.buildForm();
  }

  buildForm() {
    this.loginForm = this.fb.group({
      user_name: ['', Validators.required],
      password: ['', Validators.required],
    });
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const { user_name, password } = this.loginForm.value;

    // A wrong password or a suspended subscription is shown by the auth interceptor (COMMON.<message_key>)
    this.authService.login(user_name.trim(), password).subscribe({
      next: (result) => {
        if (!result.error && result.data?.is_authenticated) {
          const user = this.cookieService.getCookie(COOKIE_ENUM.USER_DATA);
          this.authService.setUser(user);
          this.router.navigate([homeUrlFor(user)]);
        }
      },
      error: () => {
        // already shown to the user by the auth interceptor
      },
    });
  }
}

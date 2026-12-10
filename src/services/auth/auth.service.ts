import { inject, Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Router } from '@angular/router';
import { SingleResponseData } from '@/models/shared/response/single-response-data';
import { User } from '@/models/auth/user';
import { BaseCrudService } from '@/abstracts/base-crud-service';
import { LoggedInUser } from '@/models/auth/logged-in-user';
import { ChangeCredentials } from '@/models/auth/change-credentials';

@Injectable({
  providedIn: 'root',
})
export class AuthService extends BaseCrudService<User, string> {
  serviceName: string = 'AuthService';
  router = inject(Router);

  private loggedInUser: BehaviorSubject<LoggedInUser | undefined> = new BehaviorSubject<
    LoggedInUser | undefined
  >(undefined);

  getUrlSegment(): string {
    return this.urlService.URLS.AUTH;
  }

  login(user_name: string, password: string) {
    return this.http.post<SingleResponseData<User>>(
      this.getUrlSegment() + '/login',
      {
        user_name: user_name,
        password: password,
      },
      { withCredentials: true }
    );
  }

  logout() {
    return this.http.get<SingleResponseData<string>>(this.getUrlSegment() + '/logout', {
      withCredentials: true,
    });
  }

  refreshToken() {
    return this.http.get<SingleResponseData<string>>(this.getUrlSegment() + '/refresh', {
      withCredentials: true,
    });
  }

  changeCredentials(model: ChangeCredentials) {
    return this.http.post<SingleResponseData<User>>(
      this.getUrlSegment() + '/change-credentials',
      model,
      { withCredentials: true }
    );
  }

  setUser(loggedInUser: LoggedInUser | undefined) {
    const user = loggedInUser ? Object.assign(new LoggedInUser(), loggedInUser) : undefined;
    this.loggedInUser.next(user);
  }

  getUser(): BehaviorSubject<LoggedInUser | undefined> {
    return this.loggedInUser;
  }

  hasRole(role: string): boolean {
    const roles = this.loggedInUser.value?.roles;
    if (!roles) return false;
    return Array.isArray(roles) ? roles.includes(role) : roles === role;
  }
}

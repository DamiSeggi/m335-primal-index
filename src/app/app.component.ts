import { Component, OnInit, inject } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular';
import { NetworkService } from './services/network.service';
import { StorageService } from './services/storage.service';

// AppComponent: Root component, initializes network status and dark mode.
@Component({
  selector: 'app-root',
  standalone: true,
  imports: [IonApp, IonRouterOutlet],
  template: `
    <ion-app>
      <ion-router-outlet></ion-router-outlet>
    </ion-app>
  `,
})
export class AppComponent implements OnInit {
  private readonly networkService = inject(NetworkService);
  private readonly storageService = inject(StorageService);

  async ngOnInit(): Promise<void> {
    void this.networkService.init();
    const darkMode = await this.storageService.getDarkMode();
    document.documentElement.classList.toggle('ion-palette-dark', darkMode);
  }
}

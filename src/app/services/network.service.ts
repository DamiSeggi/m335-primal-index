import { Injectable, signal } from '@angular/core';
import { Network } from '@capacitor/network';

// NetworkService: Tracks the online/offline state of the device.
@Injectable({
  providedIn: 'root',
})
export class NetworkService {
  readonly isOnline = signal<boolean>(true);

  async init(): Promise<void> {
    const status = await Network.getStatus();
    this.isOnline.set(status.connected);

    Network.addListener('networkStatusChange', (nextStatus) => {
      this.isOnline.set(nextStatus.connected);
    });
  }
}

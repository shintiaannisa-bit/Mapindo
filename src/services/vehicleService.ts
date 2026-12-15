import { Vehicle } from '../types';
import { storage } from './storage';

export const vehicleService = {
  getByUser(userId: string): Vehicle[] {
    return storage.getVehicles().filter((v) => v.userId === userId);
  },

  create(vehicle: Omit<Vehicle, 'id'>): Vehicle {
    const all = storage.getVehicles();
    const created: Vehicle = { ...vehicle, id: `veh-${Date.now()}` };
    storage.setVehicles([created, ...all]);
    return created;
  },

  update(id: string, updates: Partial<Omit<Vehicle, 'id' | 'userId'>>): Vehicle {
    const all = storage.getVehicles();
    const idx = all.findIndex((v) => v.id === id);
    if (idx === -1) throw new Error('Vehicle not found.');
    const updated = { ...all[idx], ...updates };
    all[idx] = updated;
    storage.setVehicles(all);
    return updated;
  },

  remove(id: string): void {
    const all = storage.getVehicles().filter((v) => v.id !== id);
    storage.setVehicles(all, true);
    void storage.deleteVehicleFromBackend(id).catch((err) => {
      console.warn('[MySQL Sync] Failed to delete vehicle:', err);
    });
  },
};

import { createContext, useContext } from 'react';

export const MapsAvailableContext = createContext<boolean>(false);

export function useMapsAvailable() {
  return useContext(MapsAvailableContext);
}

import { create } from "zustand";

// Shared UI state that several unrelated components need to drive:
// the sign-in dialog and the "order this product" dialog.
export const useUiStore = create((set, get) => ({
  authModal: { open: false, mode: "login" },
  orderProduct: null,
  // Product the user tried to order while signed out; reopened after sign-in.
  pendingOrderProduct: null,

  openAuthModal: (mode = "login") => set({ authModal: { open: true, mode } }),
  setAuthMode: (mode) => set((state) => ({ authModal: { ...state.authModal, mode } })),
  closeAuthModal: () =>
    set((state) => ({ authModal: { ...state.authModal, open: false }, pendingOrderProduct: null })),

  openOrderModal: (product) => set({ orderProduct: product }),
  closeOrderModal: () => set({ orderProduct: null }),

  requestOrder: (product, isSignedIn) => {
    if (isSignedIn) {
      set({ orderProduct: product });
    } else {
      set({ pendingOrderProduct: product, authModal: { open: true, mode: "login" } });
    }
  },

  // Called after a successful sign-in to continue what the user was doing.
  resumeAfterSignIn: () => {
    const { pendingOrderProduct } = get();
    set({
      authModal: { open: false, mode: "login" },
      pendingOrderProduct: null,
      orderProduct: pendingOrderProduct,
    });
  },
}));

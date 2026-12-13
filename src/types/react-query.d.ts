import "@tanstack/react-query";

declare module "@tanstack/react-query" {
  interface Register {
    mutationMeta: {
      /**
       * Failed mutations show their error as a toast (see `Providers`). Set
       * to false when the caller presents the error itself.
       */
      errorToast?: boolean;
    };
  }
}

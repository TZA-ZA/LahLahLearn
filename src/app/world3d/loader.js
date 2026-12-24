let loading = null;

/* three.js is large, so it is only fetched when a 3D screen opens */
export function loadThree() {
  if (!loading)
    loading = import('three').catch(e => {
      loading = null;
      throw e;
    });
  return loading;
}

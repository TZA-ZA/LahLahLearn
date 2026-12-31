/* Fetches a file of the city. A phone on the move loses a file now and then, so it asks again before it gives up. */
export async function get(file: string | URL, tries = 3, wait = 600): Promise<Response> {
  for (let i = 1; ; i++) {
    try {
      const res = await fetch(file);
      if (res.ok) return res;
      // a file that is not there will not be there a second later either
      if (i >= tries || (res.status < 500 && res.status !== 429)) throw new Error(`${String(file)}: ${res.status}`);
    } catch (e) {
      if (i >= tries || (e instanceof Error && /: 4\d\d$/.test(e.message) && !e.message.endsWith('429'))) throw e;
    }
    await new Promise(z => setTimeout(z, wait * i));
  }
}

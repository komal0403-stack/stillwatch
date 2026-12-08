import {handle} from "../core/api.mjs";
const prefix = "stillwatch.pages.v1.";
const store = {
  get(id) { return JSON.parse(localStorage.getItem(prefix + id)); },
  create(state) {
    if (!this.get(state.id)) localStorage.setItem(prefix + state.id, JSON.stringify(state));
  },
  save(state, revision) {
    if (this.get(state.id)?.revision !== revision) return false;
    localStorage.setItem(prefix + state.id, JSON.stringify(state));
    return true;
  }
};
export function caseRequest(url, options) {
  const request = new Request(new URL(url, location.href), options);
  const run = () => handle(request, store);
  return navigator.locks ? navigator.locks.request(prefix + new URL(request.url).searchParams.get("id"), run) : run();
}

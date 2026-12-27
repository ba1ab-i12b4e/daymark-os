import { moduleStub } from '../../ui/page.js';

export default {
  render(container, ctx) { container.replaceChildren(moduleStub(ctx.meta)); },
};

import { chainBySlug, chainMoves } from "./data/chains";

/** The moves a demo page's demo runs: a chain page's, in order, from the chain
 * catalog; the front page's, as it names them; or a move page's own, named by
 * its page. */
export const demoMoves = ({
  id,
  data,
}: {
  id: string;
  data: { moves?: string[] };
}) => {
  const [dir, name] = id.split("/");
  return dir === "chains"
    ? chainMoves(chainBySlug(name))
    : (data.moves ?? [name]);
};

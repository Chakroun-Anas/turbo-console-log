import { selectionIn, type InsertedFileCase } from './types';

/** A short arrow is opened for a selection in it, not for one beside it. */
export const besideShortArrowCases: InsertedFileCase[] = [
  {
    name: 'a dependency of useMemo is logged after the call',
    fileExtension: '.tsx',
    ...selectionIn(`function Revision({ store }) {
  const revision = useMemo(() => store.revision, [«store»]);
  return revision;
}`),
    expected: `function Revision({ store }) {
  const revision = useMemo(() => store.revision, [store]);
  console.log("🚀 ~ Revision ~ store:", store)
  return revision;
}`,
  },
  {
    name: 'a dependency of useCallback is logged after the call',
    fileExtension: '.tsx',
    ...selectionIn(`function Save({ save, id }) {
  const onSave = useCallback(() => save(id), [save, «id»]);
  return onSave;
}`),
    expected: `function Save({ save, id }) {
  const onSave = useCallback(() => save(id), [save, id]);
  console.log("🚀 ~ Save ~ id:", id)
  return onSave;
}`,
  },
  {
    name: 'a dependency of useEffect is logged after the call',
    fileExtension: '.tsx',
    ...selectionIn(`function Load({ load, id }) {
  useEffect(() => load(id), [load, «id»]);
}`),
    expected: `function Load({ load, id }) {
  useEffect(() => load(id), [load, id]);
  console.log("🚀 ~ Load ~ id:", id)
}`,
  },
  {
    name: 'a variable read in the arrow is still logged in it',
    fileExtension: '.tsx',
    ...selectionIn(`function Revision({ store }) {
  const revision = useMemo(() => «store».revision, [store]);
  return revision;
}`),
    expected: `function Revision({ store }) {
  const revision = useMemo(() => {
    console.log("🚀 ~ Revision ~ store:", store)
    return store.revision;
  }, [store]);
  return revision;
}`,
  },
  {
    name: 'another argument of a returned call is logged before the return',
    ...selectionIn(`function fill(size) {
  return Array.from({ length: «size» }, () => Math.random() * size);
}`),
    expected: `function fill(size) {
  console.log("🚀 ~ fill ~ size:", size)
  return Array.from({ length: size }, () => Math.random() * size);
}`,
  },
  {
    name: 'an argument of an earlier call of the chain is logged after the statement',
    ...selectionIn(`function top(list, max) {
  const best = list.slice(0, «max»).filter((n) => n < max);
  return best;
}`),
    expected: `function top(list, max) {
  const best = list.slice(0, max).filter((n) => n < max);
  console.log("🚀 ~ top ~ max:", max)
  return best;
}`,
  },
  {
    name: 'a property that receives an arrow calling a function of its name is logged after the assignment',
    ...selectionIn(`window.«clearTimeout» = (id) => clearTimeout(id);
done();`),
    expected: `window.clearTimeout = (id) => clearTimeout(id);
console.log("🚀 ~ window.clearTimeout:", window.clearTimeout)
done();`,
  },
  {
    name: 'a JSX attribute is not logged in the arrow of another one',
    fileExtension: '.tsx',
    ...selectionIn(`function Row({ store }) {
  return <Item «store»={store} onOpen={() => store.open()} />;
}`),
    expected: `function Row({ store }) {
  console.log("🚀 ~ Row ~ store:", store)
  return <Item store={store} onOpen={() => store.open()} />;
}`,
  },
];

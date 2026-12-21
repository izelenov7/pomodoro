import { useUiStore, VIEW_IDS, VIEW_LABELS } from '@/app/store/uiStore';
import { TabList } from '@/shared/ui';

export function ViewNav() {
  const view = useUiStore((state) => state.view);
  const setView = useUiStore((state) => state.setView);

  return (
    <TabList
      className="mt-5"
      ariaLabel="Разделы приложения"
      ids={VIEW_IDS}
      labels={VIEW_LABELS}
      active={view}
      idPrefix="tab-"
      panelIdFor={(id) => `panel-${id}`}
      onSelect={setView}
    />
  );
}

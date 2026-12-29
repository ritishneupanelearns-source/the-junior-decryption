import type { SceneObject, SceneSnapshot } from '../logic/paintTypes';
import { ObjectThumbnail } from './ObjectThumbnail';
import styles from './RightStudioPanel.module.css';

interface LayersTabProps {
  scene: SceneSnapshot;
  selectedIds: readonly string[];
  hasSelectedGroup: boolean;
  onToggleSelect: (id: string, additive: boolean) => void;
  onGroup: () => void;
  onCombine: () => void;
  onUngroup: () => void;
  onBringToFront: () => void;
  onPushToBack: () => void;
  onEnterGroup: (groupId: string) => void;
  onAnimateLayer: (id: string) => void;
}

function describeObjectType(obj: SceneObject): string {
  switch (obj.type) {
    case 'group':
      return `Group · ${obj.childIds.length} items`;
    case 'combined':
      return `Combined · ${obj.parts.length} merged`;
    case 'shape':
      return `Shape (${obj.shapeKind})`;
    case 'stroke':
      return obj.isClosed ? 'Closed Stroke' : 'Brush Stroke';
    case 'text':
      return 'Text Layer';
    case 'sticker':
      return 'Sticker Layer';
    case 'image':
      return 'Image Layer';
    case 'icon':
      return `Icon · ${obj.iconName}`;
    case 'fill-region':
      return 'Paint Fill';
  }
}

export function LayersTab({
  scene,
  selectedIds,
  hasSelectedGroup,
  onToggleSelect,
  onGroup,
  onCombine,
  onUngroup,
  onBringToFront,
  onPushToBack,
  onEnterGroup,
  onAnimateLayer,
}: LayersTabProps) {
  // Show front-most layers at the top of the stack, matching drawing editors.
  const orderedRootIds = [...scene.rootIds].reverse();

  return (
    <div className={styles.tabBody}>
      <section className={styles.cardSection} aria-label="Layer stack actions">
        <div className={styles.sectionHeaderRow}>
          <h3 className={styles.sectionHeading}>Layers</h3>
          <span className={styles.miniHint}>{selectedIds.length} picked</span>
        </div>

        <div className={styles.layerActionGrid}>
          <button
            type="button"
            className={styles.actionBtn}
            disabled={selectedIds.length < 2}
            onClick={onGroup}
            title="Keep selected layers inside one editable Group folder"
          >
            ⊞ Group
          </button>
          <button
            type="button"
            className={styles.actionBtn}
            disabled={selectedIds.length < 2}
            onClick={onCombine}
            title="Merge 2+ selected layers into 1 single combined layer"
          >
            ◈ Combine
          </button>
          <button
            type="button"
            className={styles.actionBtn}
            disabled={!hasSelectedGroup}
            onClick={onUngroup}
          >
            ⊟ Ungroup
          </button>
          <button
            type="button"
            className={styles.actionBtn}
            disabled={selectedIds.length === 0}
            onClick={onBringToFront}
          >
            ⬆ Front
          </button>
          <button
            type="button"
            className={styles.actionBtn}
            disabled={selectedIds.length === 0}
            onClick={onPushToBack}
          >
            ⬇ Back
          </button>
        </div>

        <p className={styles.layerLegend}>
          <strong>Group</strong> keeps pieces inside one folder; <strong>Combine</strong>{' '}
          merges 2+ layers into 1 single layer. You can animate any single layer or group!
        </p>
      </section>

      {orderedRootIds.length === 0 ? (
        <div className={styles.emptyCard}>
          <p className={styles.emptyNote}>
            Your layer stack is empty. Draw a shape, stroke, or stamp a sticker to create
            layers!
          </p>
        </div>
      ) : (
        <ul className={styles.layerList} aria-label="Canvas layers">
          {orderedRootIds.map((id) => {
            const obj = scene.objectsById[id];
            if (!obj) return null;
            const isSelected = selectedIds.includes(obj.id);
            const isGroup = obj.type === 'group';
            const childObjects = isGroup
              ? [...obj.childIds]
                  .reverse()
                  .map((cid) => scene.objectsById[cid])
                  .filter((c): c is SceneObject => Boolean(c))
              : [];

            return (
              <li
                key={obj.id}
                className={`${styles.layerItem} ${isSelected ? styles.layerItemSelected : ''}`}
              >
                <div className={styles.layerMainRow}>
                  <button
                    type="button"
                    className={`${styles.checkPillBtn} ${
                      isSelected ? styles.checkPillActive : ''
                    }`}
                    onClick={() => onToggleSelect(obj.id, true)}
                    aria-label={
                      isSelected ? `Deselect ${obj.name}` : `Multi-select ${obj.name}`
                    }
                    aria-pressed={isSelected}
                    title="Toggle multi-select (pick 2+ layers to Group or Combine)"
                  >
                    {isSelected ? '✓' : '+'}
                  </button>

                  <button
                    type="button"
                    className={styles.layerSelectBtn}
                    onClick={(e) => onToggleSelect(obj.id, e.shiftKey)}
                    aria-label={`Select layer ${obj.name}`}
                  >
                    <ObjectThumbnail object={obj} />
                    <div className={styles.layerMeta}>
                      <span className={styles.layerName}>{obj.name}</span>
                      <span className={styles.layerSub}>{describeObjectType(obj)}</span>
                    </div>
                  </button>

                  {isGroup ? (
                    <button
                      type="button"
                      className={styles.layerIconBtn}
                      onClick={() => onEnterGroup(obj.id)}
                      aria-label={`Open group ${obj.name}`}
                      title="Edit children inside this group"
                    >
                      ↳
                    </button>
                  ) : null}

                  <button
                    type="button"
                    className={styles.layerIconBtn}
                    onClick={() => onAnimateLayer(obj.id)}
                    aria-label={`Animate ${obj.name}`}
                    title={`Animate this ${isGroup ? 'group' : 'layer'}`}
                  >
                    ✦
                  </button>
                </div>

                {childObjects.length > 0 ? (
                  <ul
                    className={styles.groupChildList}
                    aria-label={`${obj.name} children`}
                  >
                    {childObjects.map((child) => {
                      const childSelected = selectedIds.includes(child.id);
                      return (
                        <li key={child.id} className={styles.childLayerRow}>
                          <button
                            type="button"
                            className={`${styles.childLayerBtn} ${
                              childSelected ? styles.childLayerActive : ''
                            }`}
                            onClick={() => {
                              onEnterGroup(obj.id);
                              onToggleSelect(child.id, false);
                            }}
                          >
                            <span>↳ {child.name}</span>
                            <span className={styles.childLayerType}>
                              {describeObjectType(child)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

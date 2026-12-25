import { areAtWar } from '@/store/game/nations'
import {
  isBuildingCurrentlyVisible,
  isUnitVisible,
} from '@/store/game/fog'
import { isAttackableBuilding } from '@/store/game/buildings'

interface GameEntity {
  id: number
  groupId: number
  worker?: boolean
}

interface GameState {
  units: GameEntity[]
  buildings: GameEntity[]
  activeGroup?: number
}

interface CommandContext {
  store: {
    state: {
      game: GameState
    }
  }
  selectedUnitIds: { value: number[] }
  localPosition: (event: MouseEvent) => { x: number, y: number } | null
  screenToWorld: (x: number, y: number) => { x: number, y: number }
  enqueue: (event: Record<string, unknown>) => void
  onBuildingContextMenu?: (buildingId: number, event: MouseEvent) => boolean
}

export const useCommands = (context: CommandContext) => {
  const getSelectedUnitIds = () => {
    const game = context.store.state.game
    const activeGroup = game.activeGroup || 1
    return context.selectedUnitIds.value.filter(id =>
      game.units.some(unit => unit.id === id && unit.groupId === activeGroup),
    )
  }

  const handleRightClick = (event: MouseEvent) => {
    const targetElement = event.target
    if (
      targetElement instanceof Element &&
      targetElement.closest('.game-controls, .game-result, .diplomacy-window, .diplomacy-toggle')
    ) {
      return
    }

    const game = context.store.state.game
    const selectedIds = getSelectedUnitIds()
    const entityElement = targetElement instanceof Element
      ? targetElement.closest<HTMLElement>('[data-entity-type]')
      : null

    if (entityElement) {
      const entityType = entityElement.dataset.entityType
      const targetId = Number(entityElement.dataset.entityId)

      if (
        entityType === 'building' &&
        context.onBuildingContextMenu?.(targetId, event)
      ) {
        return
      }

      if (selectedIds.length > 0) {
        const selectedUnits = game.units.filter(unit => selectedIds.includes(unit.id))

        if (entityType === 'unit') {
          const target = game.units.find(entity => entity.id === targetId)

          if (
            !target ||
            target.groupId <= 0 ||
            selectedUnits.length === 0 ||
            !isUnitVisible(game, target) ||
            !selectedUnits.every(unit => areAtWar(game, unit.groupId, target.groupId))
          ) {
            return
          }
        } else if (entityType === 'building') {
          const target = game.buildings.find(entity => entity.id === targetId)
          if (!target || !isBuildingCurrentlyVisible(game, target)) {
            return
          }
          if (target.groupId > 0 && target.groupId !== game.activeGroup &&
            !isAttackableBuilding(target)) {
            return
          }

          if (target.groupId === 0) {
            if (!selectedUnits.some(unit => unit.worker)) return
          } else if (target.groupId !== game.activeGroup) {
            if (!selectedUnits.every(unit => areAtWar(game, unit.groupId, target.groupId))) {
              return
            }
          }
        }

        const destination = entityType === 'building'
          ? context.localPosition(event)
          : null
        context.enqueue({
          type: entityType === 'building' ? 'buildingCommand' : 'attack',
          unitIds: selectedIds,
          targetType: entityType,
          targetId,
          buildingId: entityType === 'building' ? targetId : undefined,
          destination: destination
            ? context.screenToWorld(destination.x, destination.y)
            : undefined,
          append: event.shiftKey,
        })
      }
    } else if (selectedIds.length > 0) {
      const point = context.localPosition(event)
      if (point) {
        context.enqueue({
          type: 'move',
          unitIds: selectedIds,
          destination: context.screenToWorld(point.x, point.y),
          append: event.shiftKey,
        })
      }
    }
  }

  const handleGroupKeyDown = (event: KeyboardEvent) => {
    const key = event.key.toLowerCase()

    if (/^[1-3]$/.test(key)) {
      const groupId = Number(key)
      if (event.ctrlKey) {
        context.enqueue({
          type: 'assignGroup',
          unitIds: getSelectedUnitIds(),
          groupId,
        })
      } else {
        context.enqueue({ type: 'selectGroup', groupId })
      }
    }
  }

  return {
    handleRightClick,
    handleGroupKeyDown,
  }
}

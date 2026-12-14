interface CommandContext {
  selectedUnitIds: { value: number[] }
  localPosition: (event: MouseEvent) => { x: number, y: number } | null
  screenToWorld: (x: number, y: number) => { x: number, y: number }
  enqueue: (event: Record<string, unknown>) => void
  onBuildingContextMenu?: (buildingId: number, event: MouseEvent) => boolean
}

export const useCommands = (context: CommandContext) => {
  const handleRightClick = (event: MouseEvent) => {
    const targetElement = event.target
    if (
      targetElement instanceof Element &&
      targetElement.closest('.game-controls, .game-result')
    ) {
      return
    }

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

      if (context.selectedUnitIds.value.length > 0) {
        context.enqueue({
          type: entityType === 'building' ? 'buildingCommand' : 'attack',
          unitIds: context.selectedUnitIds.value,
          targetType: entityType,
          targetId,
          buildingId: entityType === 'building' ? targetId : undefined,
          append: event.shiftKey,
        })
      }
    } else if (context.selectedUnitIds.value.length > 0) {
      const point = context.localPosition(event)
      if (point) {
        context.enqueue({
          type: 'move',
          unitIds: context.selectedUnitIds.value,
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
          unitIds: context.selectedUnitIds.value,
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

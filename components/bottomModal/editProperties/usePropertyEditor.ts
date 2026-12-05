import { useMemo } from 'react';
import type { PropertyFieldType } from '@/components/bottomModal/editProperties';
import { findNode, useComponentNodeStore } from '@/editor/componentNodeStore';
import { getFlexSizingContext, getSizeMode, sizeModeStyle, type SizeMode } from '@/editor/flexSizing';
import { getChoiceOptions, type ChoiceOption, type InputKind } from '@/editor/componentNodeTypes';

const ROOT_KEYS = new Set(['content', 'x', 'y', 'placeholder', 'required', 'disabled']);

export function usePropertyEditor() {
    const componentTree = useComponentNodeStore((state) => state.componentTree);
    const selectedID = useComponentNodeStore((state) => state.selectedID);
    const editNode = useComponentNodeStore((state) => state.editNode);
    const selectedNode = useMemo(() => findNode(componentTree, selectedID), [componentTree, selectedID]);

    const getValue = (key: string): string => {
        if (!selectedNode) return '';
        if (key === 'inputKind') return selectedNode.inputKind ?? 'text';
        if (key === 'widthMode' || key === 'heightMode') {
            const axis = key === 'widthMode' ? 'width' : 'height';
            return getSizeMode(selectedNode.style, axis, getFlexSizingContext(useComponentNodeStore.getState(), selectedNode.id));
        }
        if (ROOT_KEYS.has(key)) return String((selectedNode as any)[key] ?? '');
        return String(selectedNode.style?.[key as keyof typeof selectedNode.style] ?? '');
    };

    const handleChange = (key: string, value: string, type: PropertyFieldType) => {
        if (!selectedNode) return;

        if (key === 'inputKind') {
            const inputKind = value as InputKind;
            if (inputKind === selectedNode.inputKind) return;
            const wasChoice = selectedNode.inputKind === 'radio' || selectedNode.inputKind === 'checkbox';
            const needsOption = (wasChoice || inputKind === 'radio' || inputKind === 'checkbox') && !selectedNode.options?.length;
            editNode(selectedNode.id, {
                inputKind,
                ...(needsOption && { options: wasChoice ? getChoiceOptions(selectedNode) : [{ id: 'option-1', label: 'Option 1' }] }),
            });
            return;
        }

        if (key === 'widthMode' || key === 'heightMode' || key === 'width' || key === 'height') {
            const axis = key.startsWith('width') ? 'width' : 'height';
            const state = useComponentNodeStore.getState();
            const context = getFlexSizingContext(state, selectedNode.id);
            if (key.endsWith('Mode')) {
                if (value === getSizeMode(selectedNode.style, axis, context)) return;
                const saved = selectedNode.style[axis];
                const measured = typeof saved === 'number' ? saved : state.layoutBounds[selectedNode.id]?.[axis];
                editNode(selectedNode.id, { style: sizeModeStyle(axis, value as SizeMode, context, measured || 44) });
            } else if (value.trim() === '' || Number.isFinite(Number(value))) {
                const currentMode = getSizeMode(selectedNode.style, axis, context);
                editNode(selectedNode.id, { style: sizeModeStyle(axis, value.trim() === '' ? 'fit' : currentMode === 'preferred' ? 'preferred' : 'fixed', context, Number(value)) });
            }
            return;
        }

        const isRoot = ROOT_KEYS.has(key);
        let parsedValue: string | number | boolean | undefined = value;
        if (type === 'toggle') parsedValue = value === 'true';
        if (type === 'number') {
            parsedValue = value.trim() === '' ? undefined : Number(value);
            if (parsedValue !== undefined && !Number.isFinite(parsedValue)) return;
        }

        editNode(
            selectedNode.id,
            isRoot
                ? { [key]: ['x', 'y'].includes(key) ? Number(value) : parsedValue }
                : {
                      style: { [key]: parsedValue },
                  }
        );
    };

    const stepValue = (key: string, delta: number) => {
        const current = Number(getValue(key)) || 0;
        handleChange(key, String(current + delta), 'number');
    };

    return {
        selectedNode,
        getValue,
        handleChange,
        stepValue,
        changeOptions: (options: ChoiceOption[]) => {
            if (selectedNode) editNode(selectedNode.id, { options });
        },
    };
}

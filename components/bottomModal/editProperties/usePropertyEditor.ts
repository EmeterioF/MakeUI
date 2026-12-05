import { useMemo } from 'react';
import type { PropertyFieldType } from '@/components/bottomModal/editProperties';
import { findNode, useComponentNodeStore } from '@/editor/componentNodeStore';
import { getFlexSizingContext, getSizeMode, sizeModeStyle, type SizeMode } from '@/editor/flexSizing';
import { DEFAULT_RADIO_OPTIONS } from '@/editor/componentNodeTypes';

const ROOT_KEYS = new Set(['content', 'x', 'y', 'inputKind', 'placeholder', 'optionsText', 'required', 'disabled']);

export function usePropertyEditor() {
    const componentTree = useComponentNodeStore((state) => state.componentTree);
    const selectedID = useComponentNodeStore((state) => state.selectedID);
    const editNode = useComponentNodeStore((state) => state.editNode);
    const selectedNode = useMemo(() => findNode(componentTree, selectedID), [componentTree, selectedID]);

    const getValue = (key: string): string => {
        if (!selectedNode) return '';
        if (key === 'optionsText') return selectedNode.optionsText ?? DEFAULT_RADIO_OPTIONS;
        if (key === 'widthMode' || key === 'heightMode') {
            const axis = key === 'widthMode' ? 'width' : 'height';
            return getSizeMode(selectedNode.style, axis, getFlexSizingContext(useComponentNodeStore.getState(), selectedNode.id));
        }
        if (ROOT_KEYS.has(key)) return String((selectedNode as any)[key] ?? '');
        return String(selectedNode.style?.[key as keyof typeof selectedNode.style] ?? '');
    };

    const handleChange = (key: string, value: string, type: PropertyFieldType) => {
        if (!selectedNode) return;

        if (key === 'widthMode' || key === 'heightMode' || key === 'width' || key === 'height') {
            const axis = key.startsWith('width') ? 'width' : 'height';
            const state = useComponentNodeStore.getState();
            const context = getFlexSizingContext(state, selectedNode.id);
            if (key.endsWith('Mode')) {
                if (value === getSizeMode(selectedNode.style, axis, context)) return;
                const measured = state.layoutBounds[selectedNode.id]?.[axis];
                editNode(selectedNode.id, { style: sizeModeStyle(axis, value as SizeMode, context, measured || 44) });
            } else if (value.trim() === '' || Number.isFinite(Number(value))) {
                editNode(selectedNode.id, { style: sizeModeStyle(axis, value.trim() === '' ? 'fit' : 'fixed', context, Number(value)) });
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
    };
}

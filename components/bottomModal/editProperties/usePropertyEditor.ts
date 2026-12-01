import { useMemo } from 'react';
import type { PropertyFieldType } from '@/components/bottomModal/editProperties';
import { findNode, useComponentNodeStore } from '@/editor/componentNodeStore';

const ROOT_KEYS = new Set(['content', 'x', 'y']);

export function usePropertyEditor() {
    const componentTree = useComponentNodeStore((state) => state.componentTree);
    const selectedID = useComponentNodeStore((state) => state.selectedID);
    const editNode = useComponentNodeStore((state) => state.editNode);
    const selectedNode = useMemo(() => findNode(componentTree, selectedID), [componentTree, selectedID]);

    const getValue = (key: string): string => {
        if (!selectedNode) return '';
        if (ROOT_KEYS.has(key)) return String((selectedNode as any)[key] ?? '');
        return String(selectedNode.style?.[key as keyof typeof selectedNode.style] ?? '');
    };

    const handleChange = (key: string, value: string, type: PropertyFieldType) => {
        if (!selectedNode) return;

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

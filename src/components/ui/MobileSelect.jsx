import React, { useState, useEffect } from 'react';
import { Check } from 'lucide-react';
import {
    Drawer,
    DrawerContent,
    DrawerHeader,
    DrawerTitle,
} from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";

export function MobileSelect({ value, onValueChange, children, placeholder = 'Selecione' }) {
    const [open, setOpen] = useState(false);
    const [isMobile, setIsMobile] = useState(false);
    const [options, setOptions] = useState([]);

    useEffect(() => {
        const checkMobile = () => setIsMobile(window.innerWidth < 768);
        checkMobile();
        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    useEffect(() => {
        const extractedOptions = [];
        React.Children.forEach(children, (child) => {
            if (child?.props?.children) {
                React.Children.forEach(child.props.children, (item) => {
                    if (item?.props?.value) {
                        extractedOptions.push({
                            value: item.props.value,
                            label: item.props.children
                        });
                    }
                });
            }
        });
        setOptions(extractedOptions);
    }, [children]);

    const selectedLabel = options.find(opt => opt.value === value)?.label || placeholder;

    if (!isMobile) {
        return children;
    }

    return (
        <>
            <Button
                variant="outline"
                onClick={() => setOpen(true)}
                className="w-full justify-between min-h-[44px]"
            >
                {selectedLabel}
            </Button>
            <Drawer open={open} onOpenChange={setOpen}>
                <DrawerContent>
                    <DrawerHeader>
                        <DrawerTitle>{placeholder}</DrawerTitle>
                    </DrawerHeader>
                    <div className="p-4 space-y-2 max-h-[60vh] overflow-y-auto">
                        {options.map((option) => (
                            <button
                                key={option.value}
                                onClick={() => {
                                    onValueChange(option.value);
                                    setOpen(false);
                                }}
                                className={`w-full flex items-center justify-between p-4 rounded-lg border min-h-[44px] transition-colors ${
                                    value === option.value
                                        ? 'bg-primary/10 border-primary'
                                        : 'border-border hover:bg-accent'
                                }`}
                            >
                                <span className="text-foreground">{option.label}</span>
                                {value === option.value && <Check className="w-5 h-5 text-primary" />}
                            </button>
                        ))}
                    </div>
                </DrawerContent>
            </Drawer>
        </>
    );
}
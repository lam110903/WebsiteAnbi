import type { ReactElement } from 'react';
import connectDB from '@/lib/mongodb';
import Software from '@/lib/models/software';
import SoftwareField from '@/lib/models/softwareField';
import ClientDesignSoftware from './ClientDesignSoftware';

type Software = { id: string; slug?: string; name?: string; description?: string; fieldId?: string | null; imageData?: string | null; price?: number };

export const dynamic = 'force-dynamic';

export default async function DesignSoftware(): Promise<ReactElement> {
    let fields: { _id: string; name: string; description?: string }[] = [];
    let softwares: Software[] = [];

    try {
        await connectDB();
        const fieldDocuments = await SoftwareField.find().sort({ createdAt: -1 }).lean();
        fields = fieldDocuments.map((field) => ({
            _id: String(field._id),
            name: field.name,
            description: field.description,
        }));
    } catch (err) {
        console.error('Failed to fetch fields', err);
    }

    try {
        await connectDB();
        const softwareDocuments = await Software.find().populate('field').sort({ createdAt: -1 }).lean();
        softwares = softwareDocuments.map((software) => {
            const field = software.field;
            let fieldId: string | null = null;

            if (field && typeof field === 'object' && '_id' in field) {
                fieldId = String(field._id);
            } else if (field) {
                fieldId = String(field);
            }

            return {
                id: software.slug || String(software._id),
                slug: software.slug,
                name: software.name || '',
                description: software.description || '',
                fieldId,
                imageData: software.imageData || null,
                price: typeof software.price === 'number' ? software.price : 0,
            };
        });
    } catch (err) {
        console.error('Failed to fetch softwares', err);
    }

    return <ClientDesignSoftware initialFields={fields} initialSoftwares={softwares} />;
}
import { Formik, Form } from 'formik';
import * as Yup from 'yup';
import { Input } from '../../../components/common/Input';
import { PhoneInput } from '../../../components/common/PhoneInput';
import { Button } from '../../../components/common/Button';
import { Store, StoreFormValues } from '../api/storesApi';
import Card from '../../../components/common/Card';
import { useNavigate } from 'react-router-dom';
import { Select } from '../../../components/common/Select';
import AssetUpload from '../../../components/common/AssetUpload';
import { getMediaURL } from '../../../utils/api';

interface StoreFormProps {
    title: string;
    initialData?: Store;
    onSubmit: (data: StoreFormValues) => void;
    isLoading?: boolean;
}

// Intl.supportedValuesOf is ES2022; feature-detect it since the TS lib target is ES2020
const supportedTimeZones = (): string[] => {
    const intl = Intl as unknown as { supportedValuesOf?: (key: 'timeZone') => string[] };
    return intl.supportedValuesOf?.('timeZone') ?? ['Asia/Kolkata', 'Asia/Dubai', 'Europe/London', 'America/New_York', 'UTC'];
};

const timeZoneOptions = (current?: string) => {
    const zones = supportedTimeZones();
    // Keep a saved zone selectable even if this browser lists it under another name
    if (current && !zones.includes(current)) zones.unshift(current);
    return [
        { value: '', label: 'Server default' },
        ...zones.map((zone) => ({ value: zone, label: zone.replace(/_/g, ' ') })),
    ];
};

const GST_SCHEMES = [
    { value: 'REGULAR', label: 'Regular (5% GST)' },
    { value: 'COMPOSITION', label: 'Composition scheme' },
    { value: 'UNREGISTERED', label: 'Not registered for GST' },
];

const StoreSchema = Yup.object().shape({
    gstin: Yup.string().matches(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/, {
        message: 'Enter the 15-character GSTIN', excludeEmptyString: true,
    }),
    fssai_number: Yup.string().matches(/^[0-9]{14}$/, { message: 'FSSAI number has 14 digits', excludeEmptyString: true }),
    name: Yup.string().required('Store name is required'),
    phone: Yup.string().required('Phone is required'),
    address: Yup.string().required('Address is required'),
    prefix: Yup.string()
        .required('Prefix is required')
        .min(2, 'Min 2 characters')
        .max(6, 'Max 6 characters')
        .matches(/^[A-Za-z0-9]+$/, 'Only alphanumeric characters allowed'),
});

export const StoreForm: React.FC<StoreFormProps> = ({ title, initialData, onSubmit, isLoading }) => {
    const navigate = useNavigate();
    const initialValues: StoreFormValues = {
        name: initialData?.name || '',
        phone: initialData?.phone || '',
        address: initialData?.address || '',
        prefix: initialData?.prefix || '',
        gst_scheme: initialData?.gst_scheme || 'REGULAR',
        legal_name: initialData?.legal_name || '',
        gstin: initialData?.gstin || '',
        fssai_number: initialData?.fssai_number || '',
        invoice_code: initialData?.invoice_code || '',
        prices_include_tax: initialData?.prices_include_tax ?? false,
        opening_time: initialData?.opening_time || '',
        closing_time: initialData?.closing_time || '',
        timezone: initialData?.timezone || '',
        logo_url: initialData?.logo_url || '',
        banner_url: initialData?.banner_url || '',
        logo_file: null,
        banner_file: null,
        has_pos: initialData?.has_pos ?? true,
        has_kds: initialData?.has_kds ?? true,
        require_open_shift: initialData?.require_open_shift ?? true,
        is_active: initialData?.is_active ?? true,
    };

    const generatePrefix = (setFieldValue: (field: string, value: any) => void) => {
        const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        let result = '';
        for (let i = 0; i < 6; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        setFieldValue('prefix', result);
    };

    return (
        <div>
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h3 className="text-xl font-semibold text-neutral-900 dark:text-white">{title}</h3>
                    <p className="text-sm text-neutral-500 dark:text-neutral-400">{initialData ? 'Update configuration for ' + initialData.name : 'Fill the form to create a new store'}</p>
                </div>
                <Button variant="ghost" onClick={() => navigate('/stores')} icon="ri-arrow-left-line">
                    Back to List
                </Button>
            </div>
            <div className="w-full mb-6">
                <Formik
                    initialValues={initialValues}
                    validationSchema={StoreSchema}
                    onSubmit={(values) => onSubmit(values.gst_scheme === 'UNREGISTERED' ? { ...values, gstin: '' } : values)}
                    enableReinitialize
                >
                    {({ errors, touched, setFieldValue, values }) => (
                        <Form className="space-y-6">
                            <div className="flex flex-col md:flex-row gap-3">
                                <Card className='flex-1 space-y-4'>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <Input
                                            label="Store Name"
                                            name="name"
                                            value={values.name}
                                            onChange={(e) => setFieldValue('name', e.target.value)}
                                            error={touched.name && errors.name ? (errors.name as string) : undefined}
                                            required
                                        />
                                        <PhoneInput
                                            label="Phone Number"
                                            value={values.phone}
                                            onChange={(val) => setFieldValue('phone', val)}
                                            error={touched.phone && errors.phone ? (errors.phone as string) : undefined}
                                        />
                                        <div className="md:col-span-1">
                                            <Input
                                                label="Store Prefix (2-6 Chars)"
                                                name="prefix"
                                                placeholder="e.g. RPOS or ABCXYZ"
                                                value={values.prefix}
                                                onChange={(e) => {
                                                    const val = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').substring(0, 6);
                                                    setFieldValue('prefix', val);
                                                }}
                                                error={touched.prefix && errors.prefix ? (errors.prefix as string) : undefined}
                                                required
                                                rightElement={
                                                    <button
                                                        type="button"
                                                        onClick={() => generatePrefix(setFieldValue)}
                                                        className="text-[10px] font-black bg-indigo-100 text-indigo-700 px-2 py-1 rounded-md hover:bg-indigo-600 hover:text-white transition-all uppercase tracking-tighter"
                                                    >
                                                        Generate
                                                    </button>
                                                }
                                            />
                                            <p className="text-[10px] text-zinc-400 mt-1 font-semibold">Unique 6-letter identifier used for orders</p>
                                        </div>
                                        <div className="md:col-span-1">
                                            <Input
                                                label="Address"
                                                name="address"
                                                value={values.address}
                                                onChange={(e) => setFieldValue('address', e.target.value)}
                                                error={touched.address && errors.address ? (errors.address as string) : undefined}
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="border-t border-mauve-200 dark:border-zinc-700 mt-6 pt-2">
                                        <h3 className="text-lg font-medium mb-4 text-neutral-900 dark:text-white">Configuration</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <Input
                                                label="Opening Time"
                                                name="opening_time"
                                                placeholder="09:00 AM"
                                                value={values.opening_time}
                                                onChange={(e) => setFieldValue('opening_time', e.target.value)}
                                            />
                                            <Input
                                                label="Closing Time"
                                                name="closing_time"
                                                placeholder="11:00 PM"
                                                value={values.closing_time}
                                                onChange={(e) => setFieldValue('closing_time', e.target.value)}
                                            />
                                            <div className="md:col-span-2">
                                                <Select
                                                    label="Time Zone"
                                                    placeholder="Server default"
                                                    options={timeZoneOptions(initialData?.timezone)}
                                                    value={values.timezone}
                                                    onChange={(val) => setFieldValue('timezone', val)}
                                                />
                                                <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                                                    Sets when the store's day starts and ends for "today" figures and reports.
                                                </p>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="border-t border-mauve-200 dark:border-zinc-700 pt-6">
                                        <h3 className="text-lg font-medium mb-4 text-neutral-900 dark:text-white">GST &amp; Billing</h3>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <Select
                                                label="GST Type"
                                                options={GST_SCHEMES}
                                                value={values.gst_scheme}
                                                onChange={(val) => setFieldValue('gst_scheme', val)}
                                            />
                                            <Input
                                                label="Legal Business Name"
                                                name="legal_name"
                                                value={values.legal_name ?? ''}
                                                onChange={(e) => setFieldValue('legal_name', e.target.value)}
                                                helper="As on the GST certificate"
                                            />
                                            {values.gst_scheme !== 'UNREGISTERED' && (
                                                <Input
                                                    label="GSTIN"
                                                    name="gstin"
                                                    maxLength={15}
                                                    value={values.gstin ?? ''}
                                                    onChange={(e) => setFieldValue('gstin', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                                                    error={touched.gstin && errors.gstin ? (errors.gstin as string) : undefined}
                                                />
                                            )}
                                            <Input
                                                label="FSSAI Licence Number"
                                                name="fssai_number"
                                                inputMode="numeric"
                                                maxLength={14}
                                                value={values.fssai_number ?? ''}
                                                onChange={(e) => setFieldValue('fssai_number', e.target.value.replace(/\D/g, ''))}
                                                error={touched.fssai_number && errors.fssai_number ? (errors.fssai_number as string) : undefined}
                                            />
                                            <Input
                                                label="Invoice Code (up to 4 characters)"
                                                name="invoice_code"
                                                maxLength={4}
                                                value={values.invoice_code ?? ''}
                                                onChange={(e) => setFieldValue('invoice_code', e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                                                helper="Starts every invoice number. Must differ between stores."
                                            />
                                            {values.gst_scheme === 'REGULAR' && (
                                                <label className="flex items-center gap-3 cursor-pointer md:self-center">
                                                    <input
                                                        type="checkbox"
                                                        className="h-4 w-4 accent-indigo-600"
                                                        checked={values.prices_include_tax}
                                                        onChange={(e) => setFieldValue('prices_include_tax', e.target.checked)}
                                                    />
                                                    <span className="text-sm text-neutral-900 dark:text-white">Menu prices already include GST</span>
                                                </label>
                                            )}
                                        </div>
                                    </div>

                                    <div className="border-t border-mauve-200 dark:border-zinc-700 pt-6">
                                        <h3 className="text-lg font-medium mb-4 text-neutral-900 dark:text-white">Enabled Modules</h3>
                                        <div className="flex flex-wrap gap-8">
                                            <label className="flex items-center gap-3 cursor-pointer group">
                                                <div className="relative">
                                                    <input
                                                        type="checkbox"
                                                        className="sr-only peer"
                                                        checked={values.has_pos}
                                                        onChange={(e) => setFieldValue('has_pos', e.target.checked)}
                                                    />
                                                    <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 dark:peer-focus:ring-indigo-800 rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-zinc-600 peer-checked:bg-indigo-600"></div>
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-sm font-semibold text-neutral-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">Point of Sale (POS)</span>
                                                    <span className="text-[10px] text-zinc-500">Enable order placement functionality</span>
                                                </div>
                                            </label>

                                            <label className="flex items-center gap-3 cursor-pointer group">
                                                <div className="relative">
                                                    <input
                                                        type="checkbox"
                                                        className="sr-only peer"
                                                        checked={values.has_kds}
                                                        onChange={(e) => setFieldValue('has_kds', e.target.checked)}
                                                    />
                                                    <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 dark:peer-focus:ring-indigo-800 rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-zinc-600 peer-checked:bg-indigo-600"></div>
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-sm font-semibold text-neutral-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">Kitchen Display (KDS)</span>
                                                    <span className="text-[10px] text-zinc-500">Enable real-time order tracking for kitchen</span>
                                                </div>
                                            </label>

                                            <label className="flex items-center gap-3 cursor-pointer group">
                                                <div className="relative">
                                                    <input
                                                        type="checkbox"
                                                        className="sr-only peer"
                                                        checked={values.require_open_shift ?? true}
                                                        onChange={(e) => setFieldValue('require_open_shift', e.target.checked)}
                                                    />
                                                    <div className="w-11 h-6 bg-neutral-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 dark:peer-focus:ring-indigo-800 rounded-full peer dark:bg-neutral-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-zinc-600 peer-checked:bg-indigo-600"></div>
                                                </div>
                                                <div className="flex flex-col">
                                                    <span className="text-sm font-semibold text-neutral-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">Require Open Shift</span>
                                                    <span className="text-[10px] text-zinc-500">Block POS sales until a cash drawer shift is open</span>
                                                </div>
                                            </label>
                                        </div>
                                    </div>
                                </Card>

                                <Card className='space-y-4'>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-gray-700 dark:text-zinc-300">Logo</label>
                                        {values.logo_url && <img src={getMediaURL(values.logo_url)} alt="Logo" className="h-16 w-16 object-cover rounded mb-2" />}
                                        <AssetUpload
                                            entityType="Store"
                                            entityId={initialData?.id || 'temp'}
                                            autoUpload={!!initialData?.id}
                                            multiple={false}
                                            allowedTypes={['image/*']}
                                            onUploadComplete={(assets) => setFieldValue('logo_url', assets[0].url)}
                                            onFilesChange={(files) => setFieldValue('logo_file', files[0])}
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-gray-700 dark:text-zinc-300">Banner</label>
                                        {values.banner_url && <img src={getMediaURL(values.banner_url)} alt="Banner" className="h-16 w-32 object-cover rounded mb-2" />}
                                        <AssetUpload
                                            entityType="Store"
                                            entityId={initialData?.id || 'temp'}
                                            autoUpload={!!initialData?.id}
                                            multiple={false}
                                            allowedTypes={['image/*']}
                                            onUploadComplete={(assets) => setFieldValue('banner_url', assets[0].url)}
                                            onFilesChange={(files) => setFieldValue('banner_file', files[0])}
                                        />
                                    </div>
                                </Card>
                            </div>

                            <div className="flex gap-4 pt-4 border-t border-zinc-100 dark:border-mauve-800">
                                <Button
                                    type="submit"
                                    isLoading={isLoading}
                                >
                                    {initialData ? 'Save Configuration' : 'Create Store'}
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => navigate('/stores')}
                                >
                                    Cancel
                                </Button>
                            </div>
                        </Form>
                    )}
                </Formik>
            </div>
        </div>

    );
};

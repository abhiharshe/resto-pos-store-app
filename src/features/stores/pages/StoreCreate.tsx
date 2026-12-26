import { useNavigate } from 'react-router-dom';
import { useCreateStore, StoreFormValues } from '../api/storesApi';
import { StoreForm } from '../components/StoreForm';
import toast from 'react-hot-toast';
import { getApiErrorMessage } from '../../../utils/api';
import Container from '../../../components/shared/Container';

const StoreCreatePage = () => {
    const navigate = useNavigate();
    const createMutation = useCreateStore();

    const handleSubmit = async (data: StoreFormValues) => {
        const promise = createMutation.mutateAsync(data);

        toast.promise(promise, {
            loading: 'Creating store...',
            success: 'Store created successfully!',
            error: (err) => getApiErrorMessage(err, 'Failed to create store.'),
        });

        try {
            await promise;
            navigate('/stores');
        } catch (error) {
            console.error('Error creating store:', error);
        }
    };

    return (
        <Container>
            <StoreForm
                title={`Create New Store`}
                onSubmit={handleSubmit}
                isLoading={createMutation.isPending}
            />
        </Container>
    );
};

export default StoreCreatePage;

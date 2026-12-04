import { Link } from 'react-router-dom';

// shown for any url that matches no route
export default function NotFound() {
    return (
        <main className="page">
            <h1>Page not found</h1>
            <p className="empty">
                There is nothing at this address. <Link to="/home">Go back home.</Link>
            </p>
        </main>
    );
}

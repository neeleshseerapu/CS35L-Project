import { Component } from 'react';

// catches a crash inside a page so the rest of the app keeps working
export default class PageBoundary extends Component {
    state = { failed: false };

    static getDerivedStateFromError() {
        return { failed: true };
    }

    componentDidCatch(error) {
        console.error('A page failed to render:', error);
    }

    // try again once the user goes to a different page
    componentDidUpdate(previous) {
        if (this.state.failed && previous.resetKey !== this.props.resetKey) {
            this.setState({ failed: false });
        }
    }

    render() {
        if (!this.state.failed) return this.props.children;

        return (
            <main className="page">
                <h1>This page did not load</h1>
                <p className="empty">Something went wrong while showing this page.</p>
                <p className="profile-actions">
                    <button className="btn" onClick={() => window.location.reload()}>
                        Reload the page
                    </button>
                </p>
            </main>
        );
    }
}

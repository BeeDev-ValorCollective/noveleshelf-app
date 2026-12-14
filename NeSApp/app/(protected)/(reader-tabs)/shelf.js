// app/(protected)/(tabs)/shelf.js
import { useState, useEffect, useCallback, useMemo } from 'react';
import { View, Text, FlatList, ActivityIndicator, RefreshControl, StyleSheet } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { colors } from '../../../constants/colors';
import { fonts } from '../../../constants/fonts';
import HeroComponent from '../../../components/HeroComponent';
import VerificationBanner from '../../../components/VerificationBanner';
import useShelf from '../../../hooks/useShelf';
import useAuthStore from '../../../store/authStore';
import useReadingSettingsStore from '../../../store/readingSettingsStore';

import ShelfBookRow from '../../../components/ShelfComponents/ShelfBookRow';
import EmptyShelf from '../../../components/ShelfComponents/EmptyShelf';
import SearchBar from '../../../components/LibraryComponents/SearchBar';
import OrderButton from '../../../components/LibraryComponents/OrderButton';
import OrderModal from '../../../components/LibraryComponents/OrderModal';

// 'recent' keeps the server's order (last read, then added).
// Values match UserProfile.shelf_sort choices on the server.
const SHELF_SORT_OPTIONS = [
    { value: 'recent', label: 'Recently read' },
    { value: 'read_old', label: 'Least recently read' },
    { value: 'added_new', label: 'Recently added' },
    { value: 'added_old', label: 'Oldest added' },
    { value: 'az', label: 'Title A – Z' },
    { value: 'za', label: 'Title Z – A' },
];

const authorName = (book) =>
    book?.author?.pen_name || book?.author?.author_username || '';

const toTime = (value) => (value ? new Date(value).getTime() : null);

const byTitle = (a, b) =>
    (a.book?.title || '').localeCompare(b.book?.title || '', undefined, {
        sensitivity: 'base',
    });

// Shelf entries carry started_at (added to shelf) and last_read_at (null if
// never read).
const sortShelf = (items, sortOrder) => {
    const sorted = [...items];

    switch (sortOrder) {
        case 'read_old':
            // Oldest read first; books never read go last, newest added first.
            return sorted.sort((a, b) => {
                const aRead = toTime(a.last_read_at);
                const bRead = toTime(b.last_read_at);
                if (aRead === null && bRead === null) {
                    return toTime(b.started_at) - toTime(a.started_at);
                }
                if (aRead === null) return 1;
                if (bRead === null) return -1;
                return aRead - bRead;
            });
        case 'added_new':
            return sorted.sort((a, b) => toTime(b.started_at) - toTime(a.started_at));
        case 'added_old':
            return sorted.sort((a, b) => toTime(a.started_at) - toTime(b.started_at));
        case 'az':
            return sorted.sort(byTitle);
        case 'za':
            return sorted.sort(byTitle).reverse();
        default:
            // 'recent' -- keep the server's order.
            return items;
    }
};

export default function Shelf() {
    const router = useRouter();
    const { books, loading, refreshing, error, handleRefresh } = useShelf();

    const profile = useAuthStore((state) => state.user?.profile);
    const hydrateFromProfile = useReadingSettingsStore((state) => state.hydrateFromProfile);
    const defaultSort = useReadingSettingsStore((state) => state.shelfSort);

    // Search + sort are local to this screen. The sort starts on the reader's
    // saved default (Settings > Reading Settings); changing it here is a
    // one-off that resets to the default each time the shelf is opened.
    const [searchQuery, setSearchQuery] = useState('');
    const [sortOrder, setSortOrder] = useState(defaultSort);
    const [sortModalVisible, setSortModalVisible] = useState(false);

    useEffect(() => {
        hydrateFromProfile(profile);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [profile]);

    // Follow the default when it loads or changes in Settings.
    useEffect(() => {
        setSortOrder(defaultSort);
    }, [defaultSort]);

    // Tab screens stay mounted, so reset the one-off sort on every visit.
    useFocusEffect(
        useCallback(() => {
            setSortOrder(useReadingSettingsStore.getState().shelfSort);
        }, [])
    );

    const visibleBooks = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        const filtered = query
            ? books.filter((item) =>
                (item.book?.title || '').toLowerCase().includes(query) ||
                authorName(item.book).toLowerCase().includes(query)
            )
            : books;

        return sortShelf(filtered, sortOrder);
    }, [books, searchQuery, sortOrder]);

    const currentSortLabel =
        SHELF_SORT_OPTIONS.find((option) => option.value === sortOrder)?.label ||
        'Recently read';

    const handlePressBook = (bookId) => {
        router.push(`/(protected)/(reader-tabs)/shelf/${bookId}`);
    };

    if (loading) {
        return (
            <View style={styles.loadingContainer}>
                <ActivityIndicator color={colors.primary} size="large" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <HeroComponent title="Your Shelf" />
            <View style={{ paddingHorizontal: 20 }}>
                <VerificationBanner />
            </View>

            {!error && books.length > 0 && (
                <View style={styles.searchRow}>
                    <SearchBar
                        value={searchQuery}
                        onChangeText={setSearchQuery}
                        placeholder="Search your shelf..."
                    />

                    <OrderButton
                        label={currentSortLabel}
                        onPress={() => setSortModalVisible(true)}
                        style={styles.sortButton}
                    />
                </View>
            )}

            {error ? (
                <Text style={styles.errorText}>{error}</Text>
            ) : books.length === 0 ? (
                <EmptyShelf />
            ) : (
                <FlatList
                    data={visibleBooks}
                    ListEmptyComponent={
                        <Text style={styles.noResultsText}>
                            No books match your search.
                        </Text>
                    }
                    keyExtractor={(item) => String(item.id)}
                    renderItem={({ item }) => (
                        <ShelfBookRow
                            item={item}
                            onPress={() => handlePressBook(item.book.id)}
                        />
                    )}
                    contentContainerStyle={styles.list}
                    refreshControl={
                        <RefreshControl
                            refreshing={refreshing}
                            onRefresh={handleRefresh}
                            tintColor={colors.primary}
                        />
                    }
                />
            )}

            <OrderModal
                visible={sortModalVisible}
                onClose={() => setSortModalVisible(false)}
                options={SHELF_SORT_OPTIONS}
                selectedValue={sortOrder}
                onSelect={(value) => {
                    setSortOrder(value);
                    setSortModalVisible(false);
                }}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
        paddingTop: 60,
    },
    loadingContainer: {
        flex: 1,
        backgroundColor: colors.background,
        justifyContent: 'center',
        alignItems: 'center',
    },
    list: {
        paddingHorizontal: 20,
        paddingBottom: 40,
    },
    errorText: {
        color: colors.secondary,
        fontFamily: fonts.meriendaRegular,
        fontSize: 14,
        textAlign: 'center',
        paddingVertical: 20,
    },
    searchRow: {
        flexDirection: 'row',
        paddingHorizontal: 20,
        marginBottom: 12,
        gap: 10,
        alignItems: 'center',
    },
    // Wider than the library's sort button so longer labels fit; the search
    // bar (flex: 1) takes what's left.
    sortButton: {
        minWidth: 150,
        maxWidth: 190,
    },
    noResultsText: {
        color: colors.secondary,
        fontFamily: fonts.meriendaRegular,
        fontSize: 14,
        textAlign: 'center',
        paddingVertical: 20,
    },
});
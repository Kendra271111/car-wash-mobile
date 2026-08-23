import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native'
import { useRouter } from 'expo-router'
import customerController from '../../controllers/customerController'
import CreateCustomerModal from '../customers/createCustomers'
import { MaterialIcons } from '@expo/vector-icons'

type Customer = {
  id: number
  name?: string
  email?: string
  phone?: string
}

type SortKey = 'id' | 'name' | 'email' | 'phone'
type SortDirection = 'asc' | 'desc'

type SortIndicatorProps = {
  active: boolean
  direction: SortDirection
}

const SortIndicator = ({ active, direction }: SortIndicatorProps) => {
  return (
    <Text
      className={`ml-1 text-xs ${
        active ? 'text-teal-400' : 'text-gray-700'
      }`}
    >
      {active ? (direction === 'asc' ? '↑' : '↓') : '↑↓'}
    </Text>
  )
}

const Customers = () => {
  const router = useRouter()
  const [showCreate, setShowCreate] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<SortKey>('id')
  const [sortDirection, setSortDirection] =
    useState<SortDirection>('asc')

  const loadCustomers = useCallback(
    async (isRefresh = false) => {
      if (isRefresh) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }

      setError(null)

      try {
        const data = await customerController.fetchCustomers(search)
        setCustomers(data)
      } catch (err: any) {
        setError(
          err?.response?.data?.message ||
            'Failed to load customers.'
        )
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [search]
  )

  useEffect(() => {
    let cancelled = false

    const load = async () => {
      setLoading(true)
      setError(null)

      try {
        const data = await customerController.fetchCustomers(search)

        if (!cancelled) {
          setCustomers(data)
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(
            err?.response?.data?.message ||
              'Failed to load customers.'
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    load()

    return () => {
      cancelled = true
    }
  }, [search])

  const filtered = useMemo(() => {
    if (!search.trim()) {
      return customers
    }

    const q = search.toLowerCase()

    return customers.filter(
      (customer) =>
        (customer.name || '').toLowerCase().includes(q) ||
        (customer.email || '').toLowerCase().includes(q)
    )
  }, [customers, search])

  const getSortValue = (
    customer: Customer,
    key: SortKey
  ): string | number => {
    switch (key) {
      case 'id':
        return customer.id
      case 'name':
        return (customer.name || '').toLowerCase()
      case 'email':
        return (customer.email || '').toLowerCase()
      case 'phone':
        return (customer.phone || '').toLowerCase()
    }
  }

  const sorted = useMemo(() => {
    const data = [...filtered]

    data.sort((a, b) => {
      const aValue = getSortValue(a, sortKey)
      const bValue = getSortValue(b, sortKey)

      if (aValue < bValue) {
        return sortDirection === 'asc' ? -1 : 1
      }

      if (aValue > bValue) {
        return sortDirection === 'asc' ? 1 : -1
      }

      return 0
    })

    return data
  }, [filtered, sortKey, sortDirection])

  const requestSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDirection((current) =>
        current === 'asc' ? 'desc' : 'asc'
      )
      return
    }

    setSortKey(key)
    setSortDirection('asc')
  }

  const renderHeader = (
    label: string,
    key: SortKey,
    width: string
  ) => (
    <Pressable
      onPress={() => requestSort(key)}
      className={`${width} flex-row items-center px-6 py-5`}
    >
      <Text className="text-sm font-bold text-gray-400">
        {label}
      </Text>
      <SortIndicator
        active={sortKey === key}
        direction={sortDirection}
      />
    </Pressable>
  )

  const renderCustomer = ({
    item,
    index,
  }: {
    item: Customer
    index: number
  }) => (
    <View
      className={`min-w-[900px] flex-row ${
        index % 2 === 0 ? 'bg-[#030812]' : 'bg-[#181d24]'
      }`}
    >
      <View className="w-[14%] justify-center px-6 py-5">
        <Text className="font-mono text-sm text-white">
          {item.id}
        </Text>
      </View>

      <View className="w-[22%] justify-center px-6 py-5">
        <Text className="text-base text-white">
          {item.name || ''}
        </Text>
      </View>

      <View className="w-[40%] justify-center px-6 py-5">
        <Text className="text-base text-white">
          {item.email || ''}
        </Text>
      </View>

      <View className="w-[24%] justify-center px-6 py-5">
        <Text className="text-base text-white">
          {item.phone || ''}
        </Text>
      </View>
    </View>
  )

  return (
    <View className="flex-1 bg-[#0f1727] px-4 pt-8">
      <View className="mb-6">
        <View className="flex-row items-center justify-between">
          <Text className="text-3xl font-semibold text-white">
            Customers
          </Text>

          <View className="flex-row items-center gap-3">
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search customers..."
              placeholderTextColor="#8b96aa"
              className="h-12 w-80 rounded-md border border-gray-700 bg-[#1c232b] px-4 text-base text-white"
            />

            <Pressable
              onPress={() => setShowCreate(true)}
              className="flex-row items-center gap-1 rounded-xl bg-indigo-500 px-4 py-2.5"
            >
              <MaterialIcons name="add" size={20} color="#fff" />
              <Text className="font-semibold text-white">Add Customer</Text>
            </Pressable>


            <CreateCustomerModal
              visible={showCreate}
              onClose={() => setShowCreate(false)}
              onSuccess={() => {
                // reload customers list
                loadCustomers();
              }}
            />
          </View>
        </View>

        {error && (
          <View className="mt-4 flex-row items-center justify-between rounded-lg border border-red-900 bg-red-950 px-4 py-3">
            <Text className="flex-1 text-sm text-red-300">
              {error}
            </Text>

            <Pressable
              onPress={() => loadCustomers()}
              className="ml-4 rounded-md px-3 py-2"
            >
              <Text className="text-sm font-semibold text-red-300">
                Retry
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      <View className="overflow-hidden rounded-2xl border border-gray-800 bg-[#020711]">
        {loading ? (
          <View className="items-center justify-center px-6 py-16">
            <ActivityIndicator size="large" color="#14b8a6" />

            <Text className="mt-3 text-sm text-gray-400">
              Loading customers...
            </Text>
          </View>
        ) : filtered.length === 0 ? (
          <View className="items-center justify-center px-6 py-16">
            <Text className="mb-3 text-5xl text-gray-600">
              👥
            </Text>

            <Text className="text-sm text-gray-400">
              No customers found.
            </Text>
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View className="min-w-[900px] flex-1">
              <View className="min-w-[900px] flex-row border-b border-gray-800 bg-[#080e1b]">
                {renderHeader('ID', 'id', 'w-[14%]')}
                {renderHeader('Name', 'name', 'w-[22%]')}
                {renderHeader('Email', 'email', 'w-[40%]')}
                {renderHeader('Phone', 'phone', 'w-[24%]')}
              </View>

              <FlatList
                data={sorted}
                keyExtractor={(item) => String(item.id)}
                renderItem={renderCustomer}
                refreshControl={
                  <RefreshControl
                    refreshing={refreshing}
                    onRefresh={() => loadCustomers(true)}
                    tintColor="#14b8a6"
                  />
                }
              />
            </View>
          </ScrollView>
        )}
      </View>
    </View>
  )
}

export default Customers
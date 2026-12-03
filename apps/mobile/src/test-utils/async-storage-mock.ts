import type * as AsyncStorageMock from '@react-native-async-storage/async-storage/jest'

// async-storage 3's own mock has plain methods; tests assert on them as v2's jest.fn mock allowed.
const mock = jest.requireActual<typeof AsyncStorageMock>(
  '@react-native-async-storage/async-storage/jest'
)
const storage = mock.default
storage.getItem = jest.fn(storage.getItem)
storage.setItem = jest.fn(storage.setItem)
storage.removeItem = jest.fn(storage.removeItem)
storage.getMany = jest.fn(storage.getMany)
storage.setMany = jest.fn(storage.setMany)
storage.removeMany = jest.fn(storage.removeMany)
storage.getAllKeys = jest.fn(storage.getAllKeys)
storage.clear = jest.fn(storage.clear)
module.exports = mock
